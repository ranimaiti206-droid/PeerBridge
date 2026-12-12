import express from 'express';
import type { Request, Response } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { WebSocketServer, WebSocket } from 'ws';

interface ChatParticipant {
  name: string;
  email?: string;
  meta: string;
  avatar: string;
}

interface ServerChatMessage {
  id: string;
  senderName: string;
  senderEmail?: string;
  text: string;
  timestamp: string;
  createdAt: string;
  attachmentName?: string;
}

interface ServerChatThread {
  id: string;
  requestId: string;
  requestTopic: string;
  shortTopic: string;
  lastTimestamp: string;
  participants: ChatParticipant[];
  unreadBy: Record<string, boolean>;
  messages: ServerChatMessage[];
}

interface ProjectedChatThread {
  id: string;
  peerName: string;
  peerMeta: string;
  peerAvatar: string;
  requestId: string;
  requestTopic: string;
  shortTopic: string;
  lastTimestamp: string;
  unread: boolean;
  participants: ChatParticipant[];
  unreadBy: Record<string, boolean>;
  messages: Array<{
    id: string;
    sender: 'me' | 'peer';
    senderName: string;
    senderEmail?: string;
    text: string;
    timestamp: string;
    createdAt: string;
    attachmentName?: string;
  }>;
}

const PORT = Number(process.env.PORT) || 3000;
const STORE_PATH = path.join(process.cwd(), '.peerbridge-chat-store.json');
const NOTIF_STORE_PATH = path.join(process.cwd(), '.peerbridge-notifications-store.json');

interface FirebaseAppletConfigFile {
  projectId?: string;
}

function loadFirebaseProjectId(): string | null {
  try {
    const configPath = path.join(process.cwd(), 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) return null;
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as FirebaseAppletConfigFile;
    if (
      typeof raw.projectId === 'string' &&
      raw.projectId.trim() &&
      raw.projectId !== 'remixed-project-id'
    ) {
      return raw.projectId.trim();
    }
  } catch {
    // Ignore malformed config
  }
  return null;
}

const FIREBASE_PROJECT_ID = loadFirebaseProjectId();
const adminApp = FIREBASE_PROJECT_ID
  ? getApps().length
    ? getApp()
    : initializeApp({ projectId: FIREBASE_PROJECT_ID })
  : null;
const adminAuth = adminApp ? getAuth(adminApp) : null;

interface ServerPendingNotification {
  id: string;
  senderUid: string;
  recipientUid: string;
  kind: 'response' | 'message' | 'status';
  actor?: string;
  textPrefix: string;
  highlight?: string;
  textSuffix?: string;
  kindLabel: string;
  unread: boolean;
  actionLabel?: string;
  actionRoute?: string;
  createdAtIso: string;
}

const VALID_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;
const ALLOWED_NOTIF_KINDS = new Set(['response', 'message', 'status']);
const ALLOWED_ACTION_ROUTES = new Set([
  'activities',
  'messages',
  'explore',
  'notifications',
  'trust-safety',
  'dashboard',
  'profile',
]);

function clampStr(val: unknown, max: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, max);
}

function loadNotificationsStore(): ServerPendingNotification[] {
  try {
    if (fs.existsSync(NOTIF_STORE_PATH)) {
      const raw = fs.readFileSync(NOTIF_STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as ServerPendingNotification[];
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (item) =>
            item &&
            typeof item.id === 'string' &&
            VALID_ID_RE.test(item.id) &&
            typeof item.recipientUid === 'string' &&
            VALID_ID_RE.test(item.recipientUid)
        );
      }
    }
  } catch {
    // Fall back to empty notification relay queue
  }
  return [];
}

let notificationsStore: ServerPendingNotification[] = loadNotificationsStore();

function saveNotificationsStore() {
  try {
    fs.writeFileSync(NOTIF_STORE_PATH, JSON.stringify(notificationsStore, null, 2), 'utf-8');
  } catch {
    // Ignore disk write errors in read-only environments
  }
}

const AVATARS = {
  aarav:
    'https://lh3.googleusercontent.com/aida/ALJJyrBfAR6jC8h5Kg3YN5QvxPbLLadX0VhxD64Wtj0MUlMWokPe3OQb2j3carMpf2DBGqWOydw1GfJ9hExOcxgzUJeNO_6VgHUw9wsK_yz8rF3s4xoQYcsKIPxBkGBHqpCIEo-RcGhLjd7XLwjW9w0YkPjor4UHDl6JwkXBES8U5gKsuxHDve6PIogqT2bajkuYuTVYm9-8OqkxXVJ_9IeX3kv9BGzrYOWUCqahujnbmwnWalQ-xSJj',
  sneha:
    'https://lh3.googleusercontent.com/aida/ALJJyrD07xWKkc36DFFNhrE9vyzuFwbsuG6wTA7ItLtUUSwUhz8V3TC8WgYHebJNwevRAYJekH3Zh9UGANV-3xteBoBE63XyJvX3_6nxa5rOgfgFQkpxMqgtD6wo-tCIlFV8Yins5xnqCofDAj1oO5xe-lhLrhgfn9Q0Zcq59slA8QS6z5L2MQQd31yH85gUS633knclaM-AVXLoQ4aNBoL1LHWXygC_EIoC4K7FWIvPjS-uHUPkSxY3',
  ananya:
    'https://lh3.googleusercontent.com/aida/ALJJyrC1FOryXCb0FFXuQpg1ljxOWDvDatiUN7a8YPhKAFVX6C9tSRnzSgvw1mFHEBlAEf7gshD0pZFcK0-JJPfwhyRPsXteLalTipWt0_x-YO3u_UMYgPocFpekSxPI-Zoty4ofcZVQ3_VpSTTuB-qi8PtkdTjYQ0lpiKjJnOQ4WJseHLp6OMRVA6r6xICZTyXCflPcTK2bUqlpKODjUtRjifSiZ4zSUNmSI0FIN9_UTYP45JSknWFUlQ',
  rohan:
    'https://lh3.googleusercontent.com/aida/ALJJyrAVpH8-J2gXbiXNZVQycMR80fIj6xP5Qx4oTfRLEih4QthVwwGQkEi8qIFUSWjGpm2PJI3FEoTwafN62J4Z1ctXgQ-aiSHlD--RxR7p4gM694FMnbMf7VSqp76k0vXWQiGfgUVWc2L7ylNrmLF4mEoXTiWW2aLmsk7tgZyToJRT9A50vp9SQrkaUDTeutCsZ4SoCp3b9H7xWAQGjCFvlDseZL2xQZDF61YWIAK0X38lMqc1mS8Z',
};

const SEED_THREADS: ServerChatThread[] = [
  {
    id: 'sneha',
    requestId: 'req-flask-cors',
    requestTopic: 'IT • 5th Sem • Re: Fix Flask API CORS & Render Deployment',
    shortTopic: 'Flask API CORS Debugging',
    lastTimestamp: '2m',
    participants: [
      {
        name: 'Aarav Chatterjee',
        email: 'aarav.cse23@bcetdgp.ac.in',
        meta: 'CSE • 5th Sem',
        avatar: AVATARS.aarav,
      },
      {
        name: 'Sneha Roy',
        email: 'sneha.it23@bcetdgp.ac.in',
        meta: 'IT • 5th Sem',
        avatar: AVATARS.sneha,
      },
    ],
    unreadBy: {
      'aarav chatterjee': true,
      'sneha roy': false,
    },
    messages: [
      {
        id: 'm1',
        senderName: 'Sneha Roy',
        senderEmail: 'sneha.it23@bcetdgp.ac.in',
        text: 'Hi Aarav! Saw your offer on my Flask CORS request. Are you free on campus after the 3:30 PM lab?',
        timestamp: '3:12 PM',
        createdAt: '2026-12-12T09:42:00.000Z',
      },
      {
        id: 'm2',
        senderName: 'Aarav Chatterjee',
        senderEmail: 'aarav.cse23@bcetdgp.ac.in',
        text: 'Hey Sneha! Yes, I wrap up my Compiler Design class at 4:00 PM. We can fix the Gunicorn & CORS config in 25 mins.',
        timestamp: '3:15 PM',
        createdAt: '2026-12-12T09:45:00.000Z',
      },
      {
        id: 'm3',
        senderName: 'Sneha Roy',
        senderEmail: 'sneha.it23@bcetdgp.ac.in',
        text: "Sure! Can we meet at Block B lab at 4:15 PM? I'll bring my laptop.",
        timestamp: '3:18 PM',
        createdAt: '2026-12-12T09:48:00.000Z',
      },
    ],
  },
  {
    id: 'ananya',
    requestId: 'req-ieee-paper',
    requestTopic: 'EE • 7th Sem • Re: DBMS ER Diagram Review',
    shortTopic: 'DBMS ER Diagram Review',
    lastTimestamp: '1h',
    participants: [
      {
        name: 'Aarav Chatterjee',
        email: 'aarav.cse23@bcetdgp.ac.in',
        meta: 'CSE • 5th Sem',
        avatar: AVATARS.aarav,
      },
      {
        name: 'Ananya Sen',
        email: 'ananya.ee22@bcetdgp.ac.in',
        meta: 'EE • 7th Sem',
        avatar: AVATARS.ananya,
      },
    ],
    unreadBy: {
      'aarav chatterjee': true,
      'ananya sen': false,
    },
    messages: [
      {
        id: 'm4',
        senderName: 'Ananya Sen',
        senderEmail: 'ananya.ee22@bcetdgp.ac.in',
        text: 'Hi Aarav, I checked your ER schema relationships for the attendance module.',
        timestamp: '1:40 PM',
        createdAt: '2026-12-12T08:10:00.000Z',
      },
      {
        id: 'm5',
        senderName: 'Ananya Sen',
        senderEmail: 'ananya.ee22@bcetdgp.ac.in',
        text: 'Uploaded the updated schema PDF for you.',
        timestamp: '1:45 PM',
        createdAt: '2026-12-12T08:15:00.000Z',
      },
    ],
  },
  {
    id: 'rohan',
    requestId: 'req-sih-pitch',
    requestTopic: 'ECE • 6th Sem • Re: SIH Pitch Deck Polish',
    shortTopic: 'SIH Pitch Deck Polish',
    lastTimestamp: 'Yesterday',
    participants: [
      {
        name: 'Aarav Chatterjee',
        email: 'aarav.cse23@bcetdgp.ac.in',
        meta: 'CSE • 5th Sem',
        avatar: AVATARS.aarav,
      },
      {
        name: 'Rohan Das',
        email: 'rohan.ece22@bcetdgp.ac.in',
        meta: 'ECE • 6th Sem',
        avatar: AVATARS.rohan,
      },
    ],
    unreadBy: {
      'aarav chatterjee': false,
      'rohan das': false,
    },
    messages: [
      {
        id: 'm6',
        senderName: 'Aarav Chatterjee',
        senderEmail: 'aarav.cse23@bcetdgp.ac.in',
        text: 'Sent over the updated architecture and problem-statement slides!',
        timestamp: 'Yesterday, 6:10 PM',
        createdAt: '2026-12-11T12:40:00.000Z',
      },
      {
        id: 'm7',
        senderName: 'Rohan Das',
        senderEmail: 'rohan.ece22@bcetdgp.ac.in',
        text: 'Thanks Aarav, slides look super clean now!',
        timestamp: 'Yesterday, 6:42 PM',
        createdAt: '2026-12-11T13:12:00.000Z',
      },
    ],
  },
];

function normalizeKey(value: string): string {
  return value.trim().toLowerCase();
}

function formatCurrentTime(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function loadThreadsStore(): ServerChatThread[] {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as ServerChatThread[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fall back to seeded threads
  }
  return structuredClone(SEED_THREADS);
}

let threadsStore: ServerChatThread[] = loadThreadsStore();

function saveThreadsStore() {
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(threadsStore, null, 2), 'utf-8');
  } catch {
    // Ignore disk write errors in read-only environments
  }
}

function hasParticipant(thread: ServerChatThread, userName: string, userEmail?: string): boolean {
  const nameKey = normalizeKey(userName);
  const emailKey = userEmail ? normalizeKey(userEmail) : '';
  return thread.participants.some(
    (p) =>
      normalizeKey(p.name) === nameKey ||
      (Boolean(emailKey) && Boolean(p.email) && normalizeKey(p.email!) === emailKey)
  );
}

function projectThreadForUser(
  thread: ServerChatThread,
  viewerName: string,
  viewerEmail?: string
): ProjectedChatThread {
  const viewerKey = normalizeKey(viewerName);
  const emailKey = viewerEmail ? normalizeKey(viewerEmail) : '';

  const peer =
    thread.participants.find(
      (p) =>
        normalizeKey(p.name) !== viewerKey &&
        (!emailKey || !p.email || normalizeKey(p.email) !== emailKey)
    ) || thread.participants[0];

  const viewerParticipant = thread.participants.find(
    (p) =>
      normalizeKey(p.name) === viewerKey ||
      (Boolean(emailKey) && Boolean(p.email) && normalizeKey(p.email!) === emailKey)
  );

  const effectiveViewerKey = viewerParticipant ? normalizeKey(viewerParticipant.name) : viewerKey;

  return {
    id: thread.id,
    peerName: peer.name,
    peerMeta: peer.meta,
    peerAvatar: peer.avatar,
    requestId: thread.requestId,
    requestTopic: `${peer.meta} • Re: ${thread.shortTopic}`,
    shortTopic: thread.shortTopic,
    lastTimestamp: thread.lastTimestamp,
    unread: Boolean(thread.unreadBy[effectiveViewerKey]),
    participants: thread.participants,
    unreadBy: thread.unreadBy,
    messages: thread.messages.map((m) => ({
      id: m.id,
      sender:
        normalizeKey(m.senderName) === viewerKey ||
        (Boolean(emailKey) && Boolean(m.senderEmail) && normalizeKey(m.senderEmail!) === emailKey)
          ? 'me'
          : 'peer',
      senderName: m.senderName,
      senderEmail: m.senderEmail,
      text: m.text,
      timestamp: m.timestamp,
      createdAt: m.createdAt,
      attachmentName: m.attachmentName,
    })),
  };
}

function canonicalThreadId(nameA: string, nameB: string): string {
  const pair = [normalizeKey(nameA), normalizeKey(nameB)].sort().join('__');
  return `thread:${pair.replace(/[^a-z0-9_]/g, '_')}`;
}

async function startServer() {
  const app = express();
  app.use(express.json());

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });
  const clientUsers = new Map<WebSocket, string>();

  const broadcastToParticipants = (
    thread: ServerChatThread,
    eventBuilder: (viewerName: string) => Record<string, unknown>
  ) => {
    for (const [ws, connectedUser] of clientUsers.entries()) {
      if (ws.readyState !== WebSocket.OPEN) continue;
      if (!connectedUser || hasParticipant(thread, connectedUser)) {
        ws.send(JSON.stringify(eventBuilder(connectedUser)));
      }
    }
  };

  wss.on('connection', (ws, req) => {
    try {
      const url = new URL(req.url || '/ws', `http://${req.headers.host || 'localhost'}`);
      const userParam = url.searchParams.get('user') || '';
      clientUsers.set(ws, userParam);
    } catch {
      clientUsers.set(ws, '');
    }

    ws.send(JSON.stringify({ type: 'ws:connected' }));

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as { type?: string; user?: string };
        if (msg.type === 'ws:identify' && typeof msg.user === 'string') {
          clientUsers.set(ws, msg.user);
        }
      } catch {
        // Ignore malformed client frames
      }
    });

    ws.on('close', () => {
      clientUsers.delete(ws);
    });
  });

  const broadcastWakeToRecipient = (recipientUid: string) => {
    const frame = JSON.stringify({ type: 'notification:wake', recipientUid });
    for (const [ws] of clientUsers.entries()) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(frame);
      }
    }
  };

  async function verifyAuthenticatedFirebaseUser(
    req: Request,
    res: Response
  ): Promise<{ uid: string; email?: string; name?: string } | null> {
    if (!adminAuth) {
      res.status(503).json({ error: 'Firebase authentication verification is unavailable.' });
      return null;
    }
    const authHeader = req.headers.authorization;
    if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Missing Bearer authorization token.' });
      return null;
    }
    const idToken = authHeader.slice('Bearer '.length).trim();
    if (!idToken) {
      res.status(401).json({ error: 'Empty authorization token.' });
      return null;
    }
    try {
      const decoded = await adminAuth.verifyIdToken(idToken);
      if (!decoded.uid || !VALID_ID_RE.test(decoded.uid)) {
        res.status(403).json({ error: 'Invalid Firebase user identifier.' });
        return null;
      }
      if (decoded.email_verified !== true) {
        res.status(403).json({ error: 'Verified email is required.' });
        return null;
      }
      return {
        uid: decoded.uid,
        email: typeof decoded.email === 'string' ? decoded.email : undefined,
        name: typeof decoded.name === 'string' ? decoded.name : undefined,
      };
    } catch {
      res.status(401).json({ error: 'Invalid or expired Firebase ID token.' });
      return null;
    }
  }

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/notifications/dispatch', async (req: Request, res: Response) => {
    const caller = await verifyAuthenticatedFirebaseUser(req, res);
    if (!caller) return;

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
      string,
      unknown
    >;
    const recipientUid = clampStr(body.recipientUid, 128);
    if (!VALID_ID_RE.test(recipientUid)) {
      res.status(400).json({ error: 'Valid recipientUid is required.' });
      return;
    }
    if (recipientUid === caller.uid) {
      res.status(400).json({ error: 'Cross-user dispatch cannot target the sender.' });
      return;
    }

    const kindRaw = clampStr(body.kind, 20);
    if (!ALLOWED_NOTIF_KINDS.has(kindRaw)) {
      res.status(400).json({ error: 'Invalid notification kind.' });
      return;
    }
    const kind = kindRaw as ServerPendingNotification['kind'];

    const textPrefix = clampStr(body.textPrefix, 240);
    const kindLabel = clampStr(body.kindLabel, 40);
    if (!textPrefix || !kindLabel) {
      res.status(400).json({ error: 'textPrefix and kindLabel are required.' });
      return;
    }

    const actor = clampStr(body.actor, 80) || clampStr(caller.name, 80) || 'BCET Peer';
    const highlight = clampStr(body.highlight, 160) || undefined;
    const textSuffix = clampStr(body.textSuffix, 120) || undefined;
    const actionLabel = clampStr(body.actionLabel, 40) || undefined;
    const actionRouteRaw = clampStr(body.actionRoute, 40);
    const actionRoute = ALLOWED_ACTION_ROUTES.has(actionRouteRaw) ? actionRouteRaw : undefined;

    const notifId = `notif_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const entry: ServerPendingNotification = {
      id: notifId,
      senderUid: caller.uid,
      recipientUid,
      kind,
      actor,
      textPrefix,
      highlight,
      textSuffix,
      kindLabel,
      unread: true,
      actionLabel,
      actionRoute,
      createdAtIso: new Date().toISOString(),
    };

    const existingForRecipient = notificationsStore.filter((n) => n.recipientUid === recipientUid);
    const others = notificationsStore.filter((n) => n.recipientUid !== recipientUid);
    notificationsStore = [entry, ...existingForRecipient.slice(0, 49), ...others].slice(0, 500);
    saveNotificationsStore();

    broadcastWakeToRecipient(recipientUid);
    res.status(201).json({ notification: entry });
  });

  app.get('/api/notifications', async (req: Request, res: Response) => {
    const caller = await verifyAuthenticatedFirebaseUser(req, res);
    if (!caller) return;

    const mine = notificationsStore.filter((n) => n.recipientUid === caller.uid);
    res.json({ notifications: mine });
  });

  app.post('/api/notifications/ack', async (req: Request, res: Response) => {
    const caller = await verifyAuthenticatedFirebaseUser(req, res);
    if (!caller) return;

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
      string,
      unknown
    >;
    const rawIds = Array.isArray(body.ids) ? body.ids : [];
    const ackIds = new Set(
      rawIds
        .slice(0, 50)
        .filter((id): id is string => typeof id === 'string' && VALID_ID_RE.test(id))
    );

    if (ackIds.size === 0) {
      res.json({ ok: true, removed: 0 });
      return;
    }

    const before = notificationsStore.length;
    notificationsStore = notificationsStore.filter(
      (n) => !(n.recipientUid === caller.uid && ackIds.has(n.id))
    );
    const removed = before - notificationsStore.length;
    if (removed > 0) {
      saveNotificationsStore();
    }
    res.json({ ok: true, removed });
  });

  app.get('/api/threads', (req: Request, res: Response) => {
    const userName = typeof req.query.user === 'string' ? req.query.user.trim() : '';
    const userEmail = typeof req.query.email === 'string' ? req.query.email.trim() : '';

    if (!userName) {
      res.json({ threads: [] });
      return;
    }

    const userThreads = threadsStore
      .filter((t) => hasParticipant(t, userName, userEmail))
      .map((t) => projectThreadForUser(t, userName, userEmail));

    res.json({ threads: userThreads });
  });

  app.post('/api/threads/ensure', (req: Request, res: Response) => {
    const body = req.body as {
      currentUser?: ChatParticipant;
      peer?: ChatParticipant;
      requestId?: string;
      shortTopic?: string;
      requestTopic?: string;
    };

    const currentUser = body.currentUser;
    const peer = body.peer;
    if (!currentUser?.name || !peer?.name) {
      res.status(400).json({ error: 'Both currentUser and peer are required.' });
      return;
    }

    let existing = threadsStore.find(
      (t) =>
        hasParticipant(t, currentUser.name, currentUser.email) &&
        hasParticipant(t, peer.name, peer.email)
    );

    if (!existing) {
      const newThread: ServerChatThread = {
        id: canonicalThreadId(currentUser.name, peer.name),
        requestId: body.requestId || 'req-general',
        requestTopic: body.requestTopic || `${peer.meta} • Re: ${body.shortTopic || 'Campus Help'}`,
        shortTopic: body.shortTopic || 'Peer Collaboration',
        lastTimestamp: 'New',
        participants: [currentUser, peer],
        unreadBy: {
          [normalizeKey(currentUser.name)]: false,
          [normalizeKey(peer.name)]: false,
        },
        messages: [],
      };
      threadsStore = [newThread, ...threadsStore];
      saveThreadsStore();
      existing = newThread;

      broadcastToParticipants(existing, (viewerName) => ({
        type: 'thread:upserted',
        thread: projectThreadForUser(existing!, viewerName || currentUser.name),
      }));
    }

    res.json({
      thread: projectThreadForUser(existing, currentUser.name, currentUser.email),
    });
  });

  app.post('/api/threads/:threadId/messages', (req: Request, res: Response) => {
    const threadId = String(req.params.threadId || '');
    const body = req.body as {
      id?: string;
      senderName?: string;
      senderEmail?: string;
      text?: string;
      attachmentName?: string;
    };

    const senderName = (body.senderName || '').trim();
    const cleanText = (body.text || '').trim();
    const attachmentName = body.attachmentName?.trim() || undefined;

    if (!senderName || (!cleanText && !attachmentName)) {
      res.status(400).json({ error: 'senderName and text or attachmentName are required.' });
      return;
    }

    const threadIndex = threadsStore.findIndex((t) => t.id === threadId);
    if (threadIndex === -1) {
      res.status(404).json({ error: 'Conversation not found.' });
      return;
    }

    const thread = threadsStore[threadIndex];
    const msgId =
      body.id?.trim() || `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const duplicate = thread.messages.find((m) => m.id === msgId);
    if (duplicate) {
      res.json({
        message: duplicate,
        thread: projectThreadForUser(thread, senderName, body.senderEmail),
      });
      return;
    }

    const formattedTime = formatCurrentTime();
    const savedMessage: ServerChatMessage = {
      id: msgId,
      senderName,
      senderEmail: body.senderEmail?.trim() || undefined,
      text: cleanText || `Attached file: ${attachmentName}`,
      timestamp: formattedTime,
      createdAt: new Date().toISOString(),
      attachmentName,
    };

    const nextUnreadBy: Record<string, boolean> = { ...thread.unreadBy };
    for (const p of thread.participants) {
      const key = normalizeKey(p.name);
      nextUnreadBy[key] = key !== normalizeKey(senderName);
    }

    const updatedThread: ServerChatThread = {
      ...thread,
      lastTimestamp: formattedTime,
      unreadBy: nextUnreadBy,
      messages: [...thread.messages, savedMessage],
    };

    threadsStore[threadIndex] = updatedThread;
    saveThreadsStore();

    broadcastToParticipants(updatedThread, (viewerName) => ({
      type: 'message:created',
      threadId: updatedThread.id,
      thread: projectThreadForUser(updatedThread, viewerName || senderName),
    }));

    res.status(201).json({
      message: savedMessage,
      thread: projectThreadForUser(updatedThread, senderName, body.senderEmail),
    });
  });

  app.post('/api/threads/:threadId/read', (req: Request, res: Response) => {
    const threadId = String(req.params.threadId || '');
    const body = req.body as { userName?: string };
    const userName = (body.userName || '').trim();
    if (!userName) {
      res.status(400).json({ error: 'userName is required.' });
      return;
    }

    const threadIndex = threadsStore.findIndex((t) => t.id === threadId);
    if (threadIndex === -1) {
      res.status(404).json({ error: 'Conversation not found.' });
      return;
    }

    const thread = threadsStore[threadIndex];
    const userKey = normalizeKey(userName);
    if (thread.unreadBy[userKey]) {
      threadsStore[threadIndex] = {
        ...thread,
        unreadBy: {
          ...thread.unreadBy,
          [userKey]: false,
        },
      };
      saveThreadsStore();

      broadcastToParticipants(threadsStore[threadIndex], (viewerName) => ({
        type: 'thread:read',
        threadId,
        userName,
        thread: projectThreadForUser(threadsStore[threadIndex], viewerName || userName),
      }));
    }

    res.json({ ok: true });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response, next) => {
      if (req.path.startsWith('/api')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`PeerBridge server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start PeerBridge server:', err);
  process.exit(1);
});
