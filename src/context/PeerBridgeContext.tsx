import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  INITIAL_ACTIVITIES,
  INITIAL_NOTIFICATIONS,
  INITIAL_OFFERS,
  INITIAL_REQUESTS,
  INITIAL_REVIEWS,
  INITIAL_THREADS,
  INITIAL_USER,
} from '../data/seedData';
import {
  auth,
  type AuthErrorDetail,
  db,
  formatFirebaseAuthError,
  handleFirestoreError,
  OperationType,
  resolveGoogleRedirectResult,
  signInWithGooglePopup,
  signInWithGoogleRedirectFallback,
  signOutFirebaseSession,
} from '../firebase';
import {
  ActivityTask,
  AppRoute,
  ChatMessage,
  ChatParticipant,
  ChatThread,
  HelpRequest,
  NotificationItem,
  PeerOffer,
  PeerReview,
  RequestCategory,
  SafetyReport,
  StudentUser,
} from '../types';

interface PersistedState {
  user: StudentUser;
  requests: HelpRequest[];
  offers: PeerOffer[];
  activities: ActivityTask[];
  threads: ChatThread[];
  notifications: NotificationItem[];
  reviews: PeerReview[];
  safetyReports: SafetyReport[];
  blockedPeers: string[];
}

const STORAGE_KEY = 'peerbridge_bcet_state_v1';
const SESSION_USER_KEY = 'peerbridge_session_user_v1';

function safeStr(val: string | undefined | null, max: number, fallback = ''): string {
  const cleaned = (val ?? fallback).trim();
  return cleaned.slice(0, max);
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128) || `id_${Date.now()}`;
}

function extractDeptShort(dept: string): string {
  const match = dept.match(/\(([^)]+)\)/);
  if (match?.[1]) return safeStr(match[1], 16, 'CSE');
  return safeStr(dept.split(' ')[0], 16, 'CSE');
}

function extractSemShort(sem: string): string {
  return safeStr(sem.replace(/Semester/i, 'Sem'), 20, '5th Sem');
}

function formatTsLabel(ts: unknown): string {
  if (ts instanceof Timestamp) {
    const diffMs = Date.now() - ts.toMillis();
    if (diffMs < 60_000) return 'Just now';
    if (diffMs < 3_600_000) return `${Math.max(1, Math.floor(diffMs / 60_000))}m ago`;
    if (diffMs < 86_400_000) return `${Math.floor(diffMs / 3_600_000)}h ago`;
    return ts.toDate().toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
  }
  return 'Just now';
}

function normalizeKey(value: string): string {
  return value.trim().toLowerCase();
}

function canonicalThreadId(nameA: string, nameB: string): string {
  const pair = [normalizeKey(nameA), normalizeKey(nameB)].sort().join('__');
  return `thread:${pair.replace(/[^a-z0-9_]/g, '_')}`;
}

function firestoreThreadId(uidA: string, uidB: string): string {
  const pair = [uidA, uidB].sort().join('_');
  return sanitizeId(`fs_thread_${pair}`);
}

function mergeThreadIdempotent(threads: ChatThread[], incoming: ChatThread): ChatThread[] {
  const existingIdx = threads.findIndex((t) => t.id === incoming.id);
  if (existingIdx === -1) {
    return [incoming, ...threads];
  }
  const existing = threads[existingIdx];
  const seenMsgIds = new Set(incoming.messages.map((m) => m.id));
  const mergedMessages = [
    ...incoming.messages,
    ...existing.messages.filter((m) => !seenMsgIds.has(m.id)),
  ];
  const updated: ChatThread = {
    ...incoming,
    messages: mergedMessages,
  };
  const next = [...threads];
  next[existingIdx] = updated;
  return next;
}

function normalizeOffers(offers?: PeerOffer[]): PeerOffer[] {
  if (!offers) return INITIAL_OFFERS;
  const migrated = offers.map((o) => ({
    ...o,
    helperName: o.helperName || INITIAL_USER.name,
    helperMeta: o.helperMeta || `${INITIAL_USER.departmentShort} ${INITIAL_USER.semesterShort}`,
    helperAvatar: o.helperAvatar || INITIAL_USER.avatar,
    helperRating: o.helperRating || `${INITIAL_USER.rating.toFixed(1)} ★`,
    direction: o.direction || 'outgoing',
  }));
  const existingIds = new Set(migrated.map((o) => o.id));
  const missingIncoming = INITIAL_OFFERS.filter(
    (seed) => seed.direction === 'incoming' && !existingIds.has(seed.id)
  );
  return [...migrated, ...missingIncoming];
}

function loadSessionUser(): StudentUser | null {
  try {
    if (typeof sessionStorage !== 'undefined') {
      const raw = sessionStorage.getItem(SESSION_USER_KEY);
      if (raw) {
        return JSON.parse(raw) as StudentUser;
      }
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

function loadInitialState(): PersistedState {
  const sessionUser = loadSessionUser();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed.user && Array.isArray(parsed.requests)) {
        return {
          user: sessionUser ?? parsed.user,
          requests: parsed.requests,
          offers: normalizeOffers(parsed.offers),
          activities: parsed.activities ?? INITIAL_ACTIVITIES,
          threads: parsed.threads ?? INITIAL_THREADS,
          notifications: parsed.notifications ?? INITIAL_NOTIFICATIONS,
          reviews: parsed.reviews ?? INITIAL_REVIEWS,
          safetyReports: parsed.safetyReports ?? [],
          blockedPeers: parsed.blockedPeers ?? [],
        };
      }
    }
  } catch {
    // Fallback cleanly to defaults
  }
  return {
    user: sessionUser ?? INITIAL_USER,
    requests: INITIAL_REQUESTS,
    offers: INITIAL_OFFERS,
    activities: INITIAL_ACTIVITIES,
    threads: INITIAL_THREADS,
    notifications: INITIAL_NOTIFICATIONS,
    reviews: INITIAL_REVIEWS,
    safetyReports: [],
    blockedPeers: [],
  };
}

interface PostRequestPayload {
  title: string;
  category: RequestCategory;
  deadline: string;
  description: string;
  compensationType: 'free' | 'paid';
  budgetInr?: number;
  attachmentName?: string;
}

interface PeerBridgeContextValue extends PersistedState {
  route: AppRoute;
  selectedRequestId: string;
  activeThreadId: string;
  exploreCategoryFilter: string;
  unreadMessagesCount: number;
  unreadNotificationsCount: number;
  canGoBack: boolean;
  firebaseUser: User | null;
  authReady: boolean;
  authBusy: boolean;
  authError: string | null;
  authErrorDetail: AuthErrorDetail | null;
  signInWithGoogle: () => Promise<void>;
  signInWithGoogleRedirect: () => Promise<void>;
  signOutFirebase: () => Promise<void>;
  clearAuthError: () => void;
  navigate: (route: AppRoute, options?: { requestId?: string; threadId?: string; category?: string }) => void;
  goBack: (fallbackRoute?: AppRoute) => void;
  setActiveThreadId: (id: string) => void;
  setExploreCategoryFilter: (cat: string) => void;
  updateUserProfile: (patch: Partial<StudentUser>) => void;
  postRequest: (payload: PostRequestPayload) => HelpRequest;
  cancelRequest: (requestId: string) => void;
  applyToHelp: (requestId: string, note: string) => void;
  acceptOffer: (offerId: string) => void;
  rejectOffer: (offerId: string) => void;
  openChatWithPeer: (request: HelpRequest) => void;
  openChatWithOfferPeer: (offer: PeerOffer) => void;
  openChatByPeerName: (peerName: string, peerMeta?: string, requestId?: string, title?: string) => void;
  markThreadRead: (threadId: string) => void;
  sendMessage: (threadId: string, text: string, attachmentName?: string) => void;
  markActivityComplete: (activityId: string) => void;
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;
  submitReview: (taskLabel: string, rating: string, comment: string) => void;
  submitSafetyReport: (reason: string, details: string) => SafetyReport;
  blockPeer: (peerName: string) => void;
}

const PeerBridgeContext = createContext<PeerBridgeContextValue | null>(null);

const VALID_ROUTES: AppRoute[] = [
  'landing',
  'auth',
  'dashboard',
  'explore',
  'post-request',
  'request-detail',
  'messages',
  'activities',
  'profile',
  'notifications',
  'trust-safety',
];

function parseHashRoute(): { route: AppRoute; requestId?: string } {
  const hash = window.location.hash.replace(/^#/, '');
  if (!hash) return { route: 'landing' };
  const [base, param] = hash.split('/');
  if (VALID_ROUTES.includes(base as AppRoute)) {
    return { route: base as AppRoute, requestId: param };
  }
  return { route: 'landing' };
}

interface HistoryEntry {
  route: AppRoute;
  requestId?: string;
}

export function PeerBridgeProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const initialHash = parseHashRoute();
  const [route, setRoute] = useState<AppRoute>(initialHash.route);
  const [selectedRequestId, setSelectedRequestId] = useState<string>(
    initialHash.requestId || INITIAL_REQUESTS[0].id
  );
  const [historyStack, setHistoryStack] = useState<HistoryEntry[]>([
    { route: initialHash.route, requestId: initialHash.requestId },
  ]);
  const [activeThreadId, setActiveThreadId] = useState<string>(INITIAL_THREADS[0].id);
  const [exploreCategoryFilter, setExploreCategoryFilter] = useState<string>('all');

  // Firebase Auth state
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [authBusy, setAuthBusy] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authErrorDetail, setAuthErrorDetail] = useState<AuthErrorDetail | null>(null);
  const [fatalFirestoreError, setFatalFirestoreError] = useState<Error | null>(null);

  const ignoreNextHashRef = useRef<string | null>(null);
  const routeRef = useRef<AppRoute>(route);
  const activeThreadIdRef = useRef<string>(activeThreadId);
  const userRef = useRef<StudentUser>(state.user);
  const blockedPeersRef = useRef<string[]>(state.blockedPeers);
  const threadsRef = useRef<ChatThread[]>(state.threads);
  const firebaseUserRef = useRef<User | null>(firebaseUser);
  const userSelectedThreadRef = useRef<boolean>(false);
  const threadReadyPromisesRef = useRef<Map<string, Promise<void>>>(new Map());

  routeRef.current = route;
  activeThreadIdRef.current = activeThreadId;
  userRef.current = state.user;
  blockedPeersRef.current = state.blockedPeers;
  threadsRef.current = state.threads;
  firebaseUserRef.current = firebaseUser;

  if (fatalFirestoreError) {
    throw fatalFirestoreError;
  }

  const surfaceFirestoreFailure = useCallback(
    (err: unknown, op: OperationType, path: string | null) => {
      try {
        handleFirestoreError(err, op, path);
      } catch (wrapped) {
        setFatalFirestoreError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
    []
  );

  const dispatchCrossUserNotification = useCallback(
    async (payload: {
      recipientUid?: string;
      kind: 'response' | 'message' | 'status';
      actor?: string;
      textPrefix: string;
      highlight?: string;
      textSuffix?: string;
      kindLabel: string;
      actionLabel?: string;
      actionRoute?: AppRoute;
    }) => {
      const fbUser = firebaseUserRef.current;
      if (!fbUser || !fbUser.emailVerified || typeof fetch === 'undefined') return;
      const recipientUid = payload.recipientUid ? sanitizeId(payload.recipientUid) : '';
      const senderUid = sanitizeId(fbUser.uid);
      if (!recipientUid || recipientUid === senderUid) return;

      try {
        const token = await fbUser.getIdToken();
        await fetch('/api/notifications/dispatch', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            ...payload,
            recipientUid,
          }),
        });
      } catch {
        // Non-blocking relay error
      }
    },
    []
  );

  const pullServerNotifications = useCallback(async () => {
    const fbUser = firebaseUserRef.current;
    if (!fbUser || !fbUser.emailVerified || typeof fetch === 'undefined') return;
    const uid = sanitizeId(fbUser.uid);

    try {
      const token = await fbUser.getIdToken();
      const res = await fetch('/api/notifications', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        notifications?: Array<{
          id: string;
          kind: 'response' | 'message' | 'status';
          actor?: string;
          textPrefix: string;
          highlight?: string;
          textSuffix?: string;
          kindLabel: string;
          unread: boolean;
          actionLabel?: string;
          actionRoute?: AppRoute;
        }>;
      };
      const pending = Array.isArray(data.notifications) ? data.notifications : [];
      if (pending.length === 0) return;

      const ackIds: string[] = [];
      for (const item of pending) {
        const notifDocId = sanitizeId(item.id);
        const notifDoc: Record<string, unknown> = {
          id: notifDocId,
          recipientUid: uid,
          kind: item.kind,
          textPrefix: safeStr(item.textPrefix, 240, 'Campus peer update'),
          kindLabel: safeStr(item.kindLabel, 40, 'Status Update'),
          unread: Boolean(item.unread),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (item.actor) notifDoc.actor = safeStr(item.actor, 80);
        if (item.highlight) notifDoc.highlight = safeStr(item.highlight, 160);
        if (item.textSuffix) notifDoc.textSuffix = safeStr(item.textSuffix, 120);
        if (item.actionLabel) notifDoc.actionLabel = safeStr(item.actionLabel, 40);
        if (item.actionRoute) notifDoc.actionRoute = safeStr(item.actionRoute, 40);

        try {
          await setDoc(doc(db, 'notifications', notifDocId), notifDoc);
          ackIds.push(item.id);
        } catch (err) {
          surfaceFirestoreFailure(err, OperationType.CREATE, `notifications/${notifDocId}`);
        }
      }

      if (ackIds.length > 0) {
        await fetch('/api/notifications/ack', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ ids: ackIds }),
        });
      }
    } catch {
      // Ignore transient relay errors
    }
  }, [surfaceFirestoreFailure]);

  // Persist local cache
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  // Auth Readiness Gate + Redirect Result Completion
  useEffect(() => {
    let active = true;
    void resolveGoogleRedirectResult().catch((err) => {
      if (!active) return;
      const detail = formatFirebaseAuthError(err);
      setAuthError(detail.message);
      setAuthErrorDetail(detail);
    });

    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      if (!active) return;
      setFirebaseUser(fbUser);
      if (fbUser) {
        setAuthError(null);
        setAuthErrorDetail(null);
      }
      setAuthReady(true);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Hydrate / Create Firestore User Profile & Private PII doc when authenticated
  useEffect(() => {
    if (!authReady || !firebaseUser || !firebaseUser.emailVerified) return;
    let cancelled = false;
    const uid = sanitizeId(firebaseUser.uid);

    const syncUserDocs = async () => {
      const publicPath = `users/${uid}`;
      const privatePath = `users/${uid}/private/info`;

      let publicData: Record<string, unknown> | null = null;
      let privateData: Record<string, unknown> | null = null;

      try {
        const snap = await getDoc(doc(db, 'users', uid));
        if (snap.exists()) {
          publicData = snap.data() as Record<string, unknown>;
        } else {
          const baseUser = userRef.current;
          const initialPublic = {
            uid,
            name: safeStr(firebaseUser.displayName, 80, baseUser.name),
            dept: safeStr(baseUser.department, 100, 'Computer Science & Engineering (CSE)'),
            sem: safeStr(baseUser.semester, 50, '5th Semester'),
            avatar: safeStr(firebaseUser.photoURL, 500, baseUser.avatar),
            verified: true,
            completedHelp: baseUser.completedHelp || 0,
            rating: baseUser.rating || 4.8,
            reviewCount: baseUser.reviewCount || 0,
            skills: (baseUser.skills || ['Python', 'DSA']).slice(0, 15),
            interests: (baseUser.interests || ['Peer Mentoring']).slice(0, 15),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(doc(db, 'users', uid), initialPublic);
          publicData = initialPublic;
        }
      } catch (err) {
        if (!cancelled) surfaceFirestoreFailure(err, OperationType.WRITE, publicPath);
        return;
      }

      try {
        const privSnap = await getDoc(doc(db, 'users', uid, 'private', 'info'));
        if (privSnap.exists()) {
          privateData = privSnap.data() as Record<string, unknown>;
        } else {
          const baseUser = userRef.current;
          const initialPriv = {
            uid,
            email: safeStr(firebaseUser.email, 160, baseUser.email),
            rollNumber: safeStr(baseUser.rollNumber, 40, 'BCET/CSE/23/042'),
            blockedPeers: [] as string[],
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(doc(db, 'users', uid, 'private', 'info'), initialPriv);
          privateData = initialPriv;
        }
      } catch (err) {
        if (!cancelled) surfaceFirestoreFailure(err, OperationType.WRITE, privatePath);
        return;
      }

      if (cancelled || !publicData) return;

      const deptStr = String(publicData.dept || userRef.current.department);
      const semStr = String(publicData.sem || userRef.current.semester);

      setState((prev) => {
        const hydratedUser: StudentUser = {
          ...prev.user,
          name: String(publicData?.name || prev.user.name),
          department: deptStr,
          departmentShort: extractDeptShort(deptStr),
          semester: semStr,
          semesterShort: extractSemShort(semStr),
          avatar: String(publicData?.avatar || prev.user.avatar),
          verified: Boolean(publicData?.verified ?? true),
          completedHelp: Number(publicData?.completedHelp ?? prev.user.completedHelp),
          rating: Number(publicData?.rating ?? prev.user.rating),
          reviewCount: Number(publicData?.reviewCount ?? prev.user.reviewCount),
          skills: Array.isArray(publicData?.skills)
            ? (publicData.skills as string[])
            : prev.user.skills,
          interests: Array.isArray(publicData?.interests)
            ? (publicData.interests as string[])
            : prev.user.interests,
          email: String(privateData?.email || firebaseUser.email || prev.user.email),
          rollNumber: String(privateData?.rollNumber || prev.user.rollNumber),
        };
        try {
          if (typeof sessionStorage !== 'undefined') {
            sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(hydratedUser));
          }
        } catch {
          // Ignore session storage errors
        }
        return {
          ...prev,
          user: hydratedUser,
          blockedPeers: Array.isArray(privateData?.blockedPeers)
            ? (privateData.blockedPeers as string[])
            : prev.blockedPeers,
        };
      });
    };

    void syncUserDocs();
    return () => {
      cancelled = true;
    };
  }, [authReady, firebaseUser, surfaceFirestoreFailure]);

  // Scoped Firestore listeners gated on authReady && verified firebaseUser
  useEffect(() => {
    if (!authReady || !firebaseUser || !firebaseUser.emailVerified) return;
    const uid = sanitizeId(firebaseUser.uid);

    void pullServerNotifications();

    // 1. Public Requests (sorted newest createdAt first, with fallback if composite index is absent)
    let unsubRequests: () => void = () => {};
    let disposed = false;

    const mapAndStoreRequests = (docs: Array<{ id: string; data: () => Record<string, unknown> }>) => {
      const fsReqs: HelpRequest[] = docs
        .map((d) => {
          const data = d.data();
          const badge = String(data.requesterBadge || 'CSE • 5th Sem');
          const [deptPart, semPart] = badge.split('•').map((s) => s.trim());
          const descText = String(data.description || data.summary || '');
          const createdAtMs =
            data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : Date.now();
          return {
            id: d.id,
            ownerUid: String(data.ownerUid || ''),
            title: String(data.title || ''),
            category: (data.category || 'Academic Help') as RequestCategory,
            compensationType: data.compensationType === 'paid' ? ('paid' as const) : ('free' as const),
            budgetInr: typeof data.budgetInr === 'number' ? data.budgetInr : undefined,
            deadlineLabel: String(data.deadlineLabel || 'Flexible'),
            deadlineBucket: (data.deadlineBucket || 'week') as 'today' | 'week' | 'later',
            postedAgo: formatTsLabel(data.createdAt),
            summary: String(data.summary || ''),
            fullDescription: descText.split(/\n+/).filter(Boolean),
            requesterName: String(data.requesterName || 'BCET Student'),
            requesterDept: deptPart || 'CSE',
            requesterSem: semPart || '5th Sem',
            requesterAvatar: String(data.requesterAvatar || INITIAL_USER.avatar),
            requesterRating: '4.8',
            requesterReviewCount: 5,
            requesterMemberSince: '2026',
            attachments: data.attachmentName
              ? [{ name: String(data.attachmentName), size: '240 KB', type: 'pdf' as const }]
              : [],
            isOwnRequest: data.ownerUid === uid,
            status: (data.status || 'awaiting') as HelpRequest['status'],
            offersCount: 0,
            createdAtMs,
          };
        })
        .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));

      setState((prev) => {
        const fsIds = new Set(fsReqs.map((r) => r.id));
        const nonFsLocal = prev.requests.filter((r) => !fsIds.has(r.id) && !r.ownerUid);
        return {
          ...prev,
          requests: [...fsReqs, ...nonFsLocal],
        };
      });
    };

    const subscribeRequests = (withOrderBy: boolean) => {
      const reqQuery = withOrderBy
        ? query(
            collection(db, 'requests'),
            where('isPublic', '==', true),
            orderBy('createdAt', 'desc'),
            limit(50)
          )
        : query(collection(db, 'requests'), where('isPublic', '==', true), limit(50));

      return onSnapshot(
        reqQuery,
        (snap) => mapAndStoreRequests(snap.docs),
        (err) => {
          const code =
            typeof err === 'object' && err !== null && 'code' in err
              ? String((err as { code?: unknown }).code || '')
              : '';
          if (withOrderBy && code === 'failed-precondition' && !disposed) {
            unsubRequests = subscribeRequests(false);
            return;
          }
          surfaceFirestoreFailure(err, OperationType.LIST, 'requests');
        }
      );
    };

    unsubRequests = subscribeRequests(true);

    // 2. Peer Offers (sent by user OR received on user's requests)
    const sentOffersMap = new Map<string, PeerOffer>();
    const recvOffersMap = new Map<string, PeerOffer>();

    const syncOffersState = () => {
      const mergedFs = new Map<string, PeerOffer>([...sentOffersMap, ...recvOffersMap]);
      const fsList = Array.from(mergedFs.values());
      setState((prev) => {
        const fsIds = new Set(fsList.map((o) => o.id));
        const localSeeded = prev.offers.filter(
          (o) => !fsIds.has(o.id) && !o.helperUid && !o.requesterUid
        );
        return {
          ...prev,
          offers: [...fsList, ...localSeeded],
        };
      });
    };

    const mapOfferDoc = (d: { id: string; data: () => Record<string, unknown> }, dir: 'outgoing' | 'incoming'): PeerOffer => {
      const data = d.data();
      return {
        id: d.id,
        requestId: String(data.requestId || ''),
        requestTitle: String(data.requestTitle || ''),
        requesterUid: String(data.requesterUid || ''),
        requesterName: String(data.requesterName || ''),
        requesterMeta: 'BCET Peer',
        helperUid: String(data.helperUid || ''),
        helperName: String(data.helperName || ''),
        helperMeta: String(data.helperMeta || ''),
        helperAvatar: String(data.helperAvatar || INITIAL_USER.avatar),
        helperRating: '4.8 ★',
        direction: dir,
        compensationLabel: String(data.compensationLabel || 'Voluntary'),
        status: (data.status || 'Offer Pending') as PeerOffer['status'],
        sentAgo: formatTsLabel(data.createdAt),
        note: String(data.note || ''),
      };
    };

    const unsubSentOffers = onSnapshot(
      query(collection(db, 'offers'), where('helperUid', '==', uid), limit(50)),
      (snap) => {
        sentOffersMap.clear();
        snap.docs.forEach((d) => sentOffersMap.set(d.id, mapOfferDoc(d, 'outgoing')));
        syncOffersState();
      },
      (err) => surfaceFirestoreFailure(err, OperationType.LIST, 'offers')
    );

    const unsubRecvOffers = onSnapshot(
      query(collection(db, 'offers'), where('requesterUid', '==', uid), limit(50)),
      (snap) => {
        recvOffersMap.clear();
        snap.docs.forEach((d) => recvOffersMap.set(d.id, mapOfferDoc(d, 'incoming')));
        syncOffersState();
      },
      (err) => surfaceFirestoreFailure(err, OperationType.LIST, 'offers')
    );

    // 3. Activities (ownerUid or peerUid)
    const ownerActsMap = new Map<string, ActivityTask>();
    const peerActsMap = new Map<string, ActivityTask>();

    const syncActivitiesState = () => {
      const merged = Array.from(new Map([...ownerActsMap, ...peerActsMap]).values());
      setState((prev) => {
        const fsIds = new Set(merged.map((a) => a.id));
        const localSeeded = prev.activities.filter(
          (a) => !fsIds.has(a.id) && !a.ownerUid && !a.peerUid
        );
        return {
          ...prev,
          activities: [...merged, ...localSeeded],
        };
      });
    };

    const mapActDoc = (d: { id: string; data: () => Record<string, unknown> }): ActivityTask => {
      const data = d.data();
      return {
        id: d.id,
        ownerUid: String(data.ownerUid || ''),
        peerUid: String(data.peerUid || ''),
        title: String(data.title || ''),
        peerName: String(data.peerName || ''),
        peerMeta: String(data.peerMeta || ''),
        compensationLabel: String(data.compensationLabel || 'Voluntary'),
        status: (data.status === 'Completed' ? 'Completed' : 'In Progress'),
        scheduleOrDate: String(data.scheduleOrDate || ''),
        ratingLabel: data.ratingLabel ? String(data.ratingLabel) : undefined,
      };
    };

    const unsubOwnerActs = onSnapshot(
      query(collection(db, 'activities'), where('ownerUid', '==', uid), limit(50)),
      (snap) => {
        ownerActsMap.clear();
        snap.docs.forEach((d) => ownerActsMap.set(d.id, mapActDoc(d)));
        syncActivitiesState();
      },
      (err) => surfaceFirestoreFailure(err, OperationType.LIST, 'activities')
    );

    const unsubPeerActs = onSnapshot(
      query(collection(db, 'activities'), where('peerUid', '==', uid), limit(50)),
      (snap) => {
        peerActsMap.clear();
        snap.docs.forEach((d) => peerActsMap.set(d.id, mapActDoc(d)));
        syncActivitiesState();
      },
      (err) => surfaceFirestoreFailure(err, OperationType.LIST, 'activities')
    );

    // 4. Shared Threads (creatorUid or recipientUid)
    const creatorThreadsMap = new Map<string, ChatThread>();
    const recipientThreadsMap = new Map<string, ChatThread>();

    const syncThreadsState = () => {
      const merged = Array.from(new Map([...creatorThreadsMap, ...recipientThreadsMap]).values());
      let resolvedNextThreads: ChatThread[] = [];
      setState((prev) => {
        let nextThreads = prev.threads.filter((t) => !t.isFirestore);
        for (const fsThread of merged) {
          const existing = prev.threads.find((t) => t.id === fsThread.id);
          nextThreads = mergeThreadIdempotent(nextThreads, {
            ...fsThread,
            messages: existing?.messages || [],
          });
        }
        resolvedNextThreads = nextThreads;
        return {
          ...prev,
          threads: nextThreads,
        };
      });

      if (merged.length > 0) {
        setActiveThreadId((prevId) => {
          const currentMatchesFs = merged.some((t) => t.id === prevId);
          if (currentMatchesFs) return prevId;
          if (!userSelectedThreadRef.current || !resolvedNextThreads.some((t) => t.id === prevId)) {
            return merged[0].id;
          }
          return prevId;
        });
      }
    };

    const mapThreadDoc = (d: { id: string; data: () => Record<string, unknown> }): ChatThread => {
      const data = d.data();
      const isCreator = data.creatorUid === uid;
      const peerName = String(isCreator ? data.recipientName : data.creatorName) || 'BCET Peer';
      const peerMeta = String(isCreator ? data.recipientMeta : data.creatorMeta) || 'BCET';
      const peerAvatar = String(
        (isCreator ? data.recipientAvatar : data.creatorAvatar) || INITIAL_USER.avatar
      );
      const unread = Boolean(isCreator ? data.unreadByCreator : data.unreadByRecipient);
      const shortTopic = String(data.shortTopic || 'Peer Collaboration');
      return {
        id: d.id,
        creatorUid: String(data.creatorUid || ''),
        recipientUid: String(data.recipientUid || ''),
        isFirestore: true,
        peerName,
        peerMeta,
        peerAvatar,
        requestId: String(data.requestId || 'req_general'),
        shortTopic,
        requestTopic: `${peerMeta} • Re: ${shortTopic}`,
        lastTimestamp: String(data.lastTimestamp || 'New'),
        unread,
        messages: [],
      };
    };

    const unsubCreatorThreads = onSnapshot(
      query(collection(db, 'threads'), where('creatorUid', '==', uid), limit(50)),
      (snap) => {
        creatorThreadsMap.clear();
        snap.docs.forEach((d) => creatorThreadsMap.set(d.id, mapThreadDoc(d)));
        syncThreadsState();
      },
      (err) => surfaceFirestoreFailure(err, OperationType.LIST, 'threads')
    );

    const unsubRecipientThreads = onSnapshot(
      query(collection(db, 'threads'), where('recipientUid', '==', uid), limit(50)),
      (snap) => {
        recipientThreadsMap.clear();
        snap.docs.forEach((d) => recipientThreadsMap.set(d.id, mapThreadDoc(d)));
        syncThreadsState();
      },
      (err) => surfaceFirestoreFailure(err, OperationType.LIST, 'threads')
    );

    // 5. Owner-Scoped Notifications
    const unsubNotifs = onSnapshot(
      query(collection(db, 'notifications'), where('recipientUid', '==', uid), limit(50)),
      (snap) => {
        const fsNotifs: NotificationItem[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            isFirestore: true,
            kind: (data.kind || 'status') as NotificationItem['kind'],
            actor: data.actor ? String(data.actor) : undefined,
            textPrefix: String(data.textPrefix || ''),
            highlight: data.highlight ? String(data.highlight) : undefined,
            textSuffix: data.textSuffix ? String(data.textSuffix) : undefined,
            timeAgo: formatTsLabel(data.createdAt),
            kindLabel: String(data.kindLabel || 'Status Update'),
            unread: Boolean(data.unread),
            actionLabel: data.actionLabel ? String(data.actionLabel) : undefined,
            actionRoute: data.actionRoute as AppRoute | undefined,
          };
        });
        setState((prev) => {
          const fsIds = new Set(fsNotifs.map((n) => n.id));
          const localOnly = prev.notifications.filter((n) => !fsIds.has(n.id) && !n.isFirestore);
          return {
            ...prev,
            notifications: [...fsNotifs, ...localOnly],
          };
        });
      },
      (err) => surfaceFirestoreFailure(err, OperationType.LIST, 'notifications')
    );

    // 6. Public Reviews
    const unsubReviews = onSnapshot(
      query(collection(db, 'reviews'), where('isPublic', '==', true), limit(50)),
      (snap) => {
        const fsReviews: PeerReview[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            reviewerName: String(data.reviewerName || ''),
            reviewerMeta: String(data.reviewerMeta || ''),
            reviewerAvatar: String(data.reviewerAvatar || INITIAL_USER.avatar),
            date: String(data.date || 'Today'),
            rating: String(data.rating || '5.0 ★'),
            comment: String(data.comment || ''),
          };
        });
        setState((prev) => {
          const fsIds = new Set(fsReviews.map((r) => r.id));
          const localOnly = prev.reviews.filter((r) => !fsIds.has(r.id));
          return {
            ...prev,
            reviews: [...fsReviews, ...localOnly],
          };
        });
      },
      (err) => surfaceFirestoreFailure(err, OperationType.LIST, 'reviews')
    );

    // 7. Reporter-Scoped Safety Reports
    const unsubSafetyReports = onSnapshot(
      query(collection(db, 'safetyReports'), where('reporterUid', '==', uid), limit(25)),
      (snap) => {
        const fsReports: SafetyReport[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            reporterUid: String(data.reporterUid || ''),
            reporterName: String(data.reporterName || ''),
            reason: String(data.reason || ''),
            details: String(data.details || ''),
            status: (data.status || 'submitted') as SafetyReport['status'],
            createdAt: formatTsLabel(data.createdAt),
          };
        });
        setState((prev) => {
          const fsIds = new Set(fsReports.map((r) => r.id));
          const localOnly = prev.safetyReports.filter((r) => !fsIds.has(r.id) && !r.reporterUid);
          return {
            ...prev,
            safetyReports: [...fsReports, ...localOnly],
          };
        });
      },
      (err) => surfaceFirestoreFailure(err, OperationType.LIST, 'safetyReports')
    );

    return () => {
      disposed = true;
      unsubRequests();
      unsubSentOffers();
      unsubRecvOffers();
      unsubOwnerActs();
      unsubPeerActs();
      unsubCreatorThreads();
      unsubRecipientThreads();
      unsubNotifs();
      unsubReviews();
      unsubSafetyReports();
    };
  }, [authReady, firebaseUser, pullServerNotifications, surfaceFirestoreFailure]);

  // Real-time Firestore subcollection listener for active Firestore chat thread
  const activeThreadIsFirestore = useMemo(
    () => state.threads.some((t) => t.id === activeThreadId && t.isFirestore),
    [state.threads, activeThreadId]
  );

  useEffect(() => {
    if (!authReady || !firebaseUser || !firebaseUser.emailVerified) return;
    if (!activeThreadId || !activeThreadIsFirestore) return;

    const uid = sanitizeId(firebaseUser.uid);
    const msgPath = `threads/${activeThreadId}/messages`;
    const msgQuery = query(
      collection(db, 'threads', activeThreadId, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(100)
    );

    const unsubMsgs = onSnapshot(
      msgQuery,
      (snap) => {
        const messages: ChatMessage[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            sender: data.senderUid === uid ? 'me' : 'peer',
            senderUid: String(data.senderUid || ''),
            senderName: String(data.senderName || ''),
            text: String(data.text || ''),
            timestamp: String(data.timestamp || ''),
            attachmentName: data.attachmentName ? String(data.attachmentName) : undefined,
          };
        });
        setState((prev) => ({
          ...prev,
          threads: prev.threads.map((t) =>
            t.id === activeThreadId ? { ...t, messages } : t
          ),
        }));
      },
      (err) => surfaceFirestoreFailure(err, OperationType.LIST, msgPath)
    );

    return () => unsubMsgs();
  }, [authReady, firebaseUser, activeThreadId, activeThreadIsFirestore, surfaceFirestoreFailure]);

  const signInWithGoogle = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    setAuthErrorDetail(null);
    try {
      const signedIn = await signInWithGooglePopup();
      if (signedIn) {
        setFirebaseUser(signedIn);
      }
    } catch (err) {
      const detail = formatFirebaseAuthError(err);
      setAuthError(detail.message);
      setAuthErrorDetail(detail);
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const signInWithGoogleRedirect = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    setAuthErrorDetail(null);
    try {
      await signInWithGoogleRedirectFallback();
    } catch (err) {
      const detail = formatFirebaseAuthError(err);
      setAuthError(detail.message);
      setAuthErrorDetail(detail);
      setAuthBusy(false);
    }
  }, []);

  const signOutFirebase = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    setAuthErrorDetail(null);
    try {
      await signOutFirebaseSession();
    } catch (err) {
      const detail = formatFirebaseAuthError(err);
      setAuthError(detail.message);
      setAuthErrorDetail(detail);
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
    setAuthErrorDetail(null);
  }, []);

  const markThreadRead = useCallback(
    (threadId: string) => {
      if (!threadId) return;
      const targetThread = threadsRef.current.find((t) => t.id === threadId);
      if (targetThread?.unread) {
        setState((prev) => ({
          ...prev,
          threads: prev.threads.map((t) => (t.id === threadId ? { ...t, unread: false } : t)),
        }));
      }

      const fbUser = firebaseUserRef.current;
      if (targetThread?.isFirestore && fbUser && fbUser.emailVerified) {
        if (!targetThread.unread) return;
        const uid = sanitizeId(fbUser.uid);
        const isCreator = targetThread.creatorUid === uid;
        const fieldPatch = isCreator
          ? { unreadByCreator: false, updatedAt: serverTimestamp() }
          : { unreadByRecipient: false, updatedAt: serverTimestamp() };
        void updateDoc(doc(db, 'threads', threadId), fieldPatch).catch((err) =>
          surfaceFirestoreFailure(err, OperationType.UPDATE, `threads/${threadId}`)
        );
        return;
      }

      if (targetThread?.unread && typeof fetch !== 'undefined') {
        void fetch(`/api/threads/${encodeURIComponent(threadId)}/read`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userName: userRef.current.name }),
        }).catch(() => {
          // Ignore network errors
        });
      }
    },
    [surfaceFirestoreFailure]
  );

  const fetchThreadsForUser = useCallback(async (targetUser: StudentUser) => {
    if (typeof fetch === 'undefined' || !targetUser.name.trim()) return;
    try {
      const params = new URLSearchParams({
        user: targetUser.name,
        email: targetUser.email || '',
      });
      const res = await fetch(`/api/threads?${params.toString()}`);
      if (!res.ok) return;
      const data = (await res.json()) as { threads?: ChatThread[] };
      if (!Array.isArray(data.threads)) return;
      const serverThreads = data.threads;
      setState((prev) => {
        const fsThreads = prev.threads.filter((t) => t.isFirestore);
        const fsIds = new Set(fsThreads.map((t) => t.id));
        const nonFsServer = serverThreads.filter((t) => !fsIds.has(t.id));
        return {
          ...prev,
          threads: [...fsThreads, ...nonFsServer],
        };
      });
      setActiveThreadId((prevId) => {
        if (prevId.startsWith('fs_thread_')) return prevId;
        if (serverThreads.some((t) => t.id === prevId)) return prevId;
        return serverThreads[0]?.id || prevId;
      });
    } catch {
      // Keep local fallback threads if server is unavailable
    }
  }, []);

  useEffect(() => {
    void fetchThreadsForUser(state.user);
  }, [state.user.name, state.user.email, fetchThreadsForUser]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof WebSocket === 'undefined') return;
    if (!state.user.name.trim()) return;

    let disposed = false;
    let socket: WebSocket | null = null;
    let reconnectTimer: number | null = null;

    const connect = () => {
      if (disposed) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws?user=${encodeURIComponent(
        state.user.name
      )}`;
      socket = new WebSocket(wsUrl);

      socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data as string) as {
            type?: string;
            recipientUid?: string;
            thread?: ChatThread;
          };
          if (payload.type === 'notification:wake') {
            const fbUser = firebaseUserRef.current;
            if (
              fbUser &&
              fbUser.emailVerified &&
              payload.recipientUid === sanitizeId(fbUser.uid)
            ) {
              void pullServerNotifications();
            }
            return;
          }
          if (
            (payload.type === 'message:created' ||
              payload.type === 'thread:upserted' ||
              payload.type === 'thread:read') &&
            payload.thread
          ) {
            const incoming = payload.thread;
            const isViewingThread =
              routeRef.current === 'messages' && activeThreadIdRef.current === incoming.id;

            const normalizedIncoming: ChatThread =
              isViewingThread && incoming.unread
                ? { ...incoming, unread: false }
                : incoming;

            setState((prev) => ({
              ...prev,
              threads: mergeThreadIdempotent(prev.threads, normalizedIncoming),
            }));

            if (isViewingThread && incoming.unread) {
              markThreadRead(incoming.id);
            }
          }
        } catch {
          // Ignore malformed WS payloads
        }
      };

      socket.onclose = () => {
        if (!disposed) {
          reconnectTimer = window.setTimeout(connect, 2500);
        }
      };
    };

    connect();

    return () => {
      disposed = true;
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
      }
      if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
        socket.close();
      }
    };
  }, [state.user.name, markThreadRead, pullServerNotifications]);

  useEffect(() => {
    const onHashChange = () => {
      if (ignoreNextHashRef.current && window.location.hash === ignoreNextHashRef.current) {
        ignoreNextHashRef.current = null;
        return;
      }
      ignoreNextHashRef.current = null;
      const parsed = parseHashRoute();
      setRoute(parsed.route);
      if (parsed.requestId) {
        setSelectedRequestId(parsed.requestId);
      }
      setHistoryStack((prev) => {
        const top = prev[prev.length - 1];
        if (top && top.route === parsed.route && top.requestId === parsed.requestId) {
          return prev;
        }
        return [...prev.slice(-49), { route: parsed.route, requestId: parsed.requestId }];
      });
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const syncHash = (nextRoute: AppRoute, requestId?: string) => {
    const targetHash =
      nextRoute === 'request-detail' && requestId
        ? `#request-detail/${requestId}`
        : `#${nextRoute}`;
    if (window.location.hash !== targetHash) {
      ignoreNextHashRef.current = targetHash;
      window.location.hash = targetHash;
    }
  };

  const navigate = (
    nextRoute: AppRoute,
    options?: { requestId?: string; threadId?: string; category?: string }
  ) => {
    if (options?.requestId) {
      setSelectedRequestId(options.requestId);
    }
    if (options?.threadId) {
      userSelectedThreadRef.current = true;
      setActiveThreadId(options.threadId);
      markThreadRead(options.threadId);
    }
    if (options?.category !== undefined) {
      setExploreCategoryFilter(options.category);
    }
    setRoute(nextRoute);
    setHistoryStack((prev) => {
      const top = prev[prev.length - 1];
      if (top && top.route === nextRoute && top.requestId === options?.requestId) {
        return prev;
      }
      return [...prev.slice(-49), { route: nextRoute, requestId: options?.requestId }];
    });
    syncHash(nextRoute, options?.requestId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goBack = (fallbackRoute: AppRoute = 'dashboard') => {
    if (historyStack.length > 1) {
      const nextStack = historyStack.slice(0, -1);
      const target = nextStack[nextStack.length - 1];
      setHistoryStack(nextStack);
      setRoute(target.route);
      if (target.requestId) {
        setSelectedRequestId(target.requestId);
      }
      syncHash(target.route, target.requestId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    navigate(fallbackRoute);
  };

  const updateUserProfile = (patch: Partial<StudentUser>) => {
    const prevUser = userRef.current;
    const nextUser: StudentUser = {
      ...prevUser,
      ...patch,
      departmentShort:
        patch.departmentShort ??
        (patch.department ? extractDeptShort(patch.department) : prevUser.departmentShort),
      semesterShort:
        patch.semesterShort ??
        (patch.semester ? extractSemShort(patch.semester) : prevUser.semesterShort),
    };
    userRef.current = nextUser;

    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(nextUser));
      }
    } catch {
      // Ignore session storage errors
    }

    setState((prev) => ({
      ...prev,
      user: {
        ...prev.user,
        ...patch,
        departmentShort: nextUser.departmentShort,
        semesterShort: nextUser.semesterShort,
      },
    }));

    const fbUser = firebaseUserRef.current;
    if (fbUser && fbUser.emailVerified) {
      const uid = sanitizeId(fbUser.uid);
      const publicPatch: Record<string, unknown> = {
        name: safeStr(nextUser.name, 80, 'BCET Student'),
        dept: safeStr(nextUser.department, 100, 'Computer Science & Engineering (CSE)'),
        sem: safeStr(nextUser.semester, 50, '5th Semester'),
        avatar: safeStr(nextUser.avatar, 500, INITIAL_USER.avatar),
        completedHelp: nextUser.completedHelp,
        rating: nextUser.rating,
        reviewCount: nextUser.reviewCount,
        skills: (nextUser.skills || []).slice(0, 15).map((s) => safeStr(s, 40)).filter(Boolean),
        interests: (nextUser.interests || []).slice(0, 15).map((i) => safeStr(i, 40)).filter(Boolean),
        updatedAt: serverTimestamp(),
      };
      void updateDoc(doc(db, 'users', uid), publicPatch).catch((err) =>
        surfaceFirestoreFailure(err, OperationType.UPDATE, `users/${uid}`)
      );

      if (patch.email !== undefined || patch.rollNumber !== undefined) {
        void updateDoc(doc(db, 'users', uid, 'private', 'info'), {
          email: safeStr(nextUser.email, 160),
          rollNumber: safeStr(nextUser.rollNumber, 40),
          updatedAt: serverTimestamp(),
        }).catch((err) =>
          surfaceFirestoreFailure(err, OperationType.UPDATE, `users/${uid}/private/info`)
        );
      }
    }
  };

  const postRequest = (payload: PostRequestPayload): HelpRequest => {
    const fbUser = firebaseUserRef.current;
    const ownerUid = fbUser && fbUser.emailVerified ? sanitizeId(fbUser.uid) : undefined;
    const reqId = `req_${Date.now()}`;
    const deadlineDate = payload.deadline ? new Date(payload.deadline) : new Date();
    const formattedDeadline = isNaN(deadlineDate.getTime())
      ? 'Due 18 Dec'
      : `Due ${deadlineDate.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}`;

    const cleanTitle = safeStr(payload.title, 160, 'Campus Peer Request');
    const cleanDesc = safeStr(payload.description, 4000, cleanTitle);
    const cleanSummary =
      cleanDesc.slice(0, 140) + (cleanDesc.length > 140 ? '...' : '');

    const newRequest: HelpRequest = {
      id: reqId,
      ownerUid,
      title: cleanTitle,
      category: payload.category,
      compensationType: payload.compensationType,
      budgetInr: payload.compensationType === 'paid' ? payload.budgetInr || 250 : undefined,
      deadlineLabel: safeStr(formattedDeadline, 60),
      deadlineBucket: 'week',
      postedAgo: 'Just now',
      summary: safeStr(cleanSummary, 240, cleanTitle),
      fullDescription: cleanDesc.split(/\n+/).filter(Boolean),
      requesterName: safeStr(state.user.name, 80, 'BCET Student'),
      requesterDept: state.user.departmentShort,
      requesterSem: state.user.semesterShort,
      requesterAvatar: safeStr(state.user.avatar, 500, INITIAL_USER.avatar),
      requesterRating: state.user.rating.toFixed(1),
      requesterReviewCount: state.user.reviewCount,
      requesterMemberSince: 'Jul 2025',
      attachments: payload.attachmentName
        ? [{ name: safeStr(payload.attachmentName, 180), size: '240 KB', type: 'pdf' }]
        : [],
      isOwnRequest: true,
      status: 'awaiting',
      offersCount: 0,
    };

    const notifId = `notif_${Date.now()}`;
    const newNotif: NotificationItem = {
      id: notifId,
      kind: 'status',
      textPrefix: 'Your request',
      highlight: newRequest.title,
      textSuffix: 'is now live on BCET PeerBridge.',
      timeAgo: 'Just now',
      kindLabel: 'Status Update',
      unread: true,
      actionLabel: 'View',
      actionRoute: 'activities',
    };

    setState((prev) => ({
      ...prev,
      requests: [newRequest, ...prev.requests],
      notifications: [newNotif, ...prev.notifications],
    }));

    if (ownerUid) {
      const fsRequest: Record<string, unknown> = {
        id: reqId,
        ownerUid,
        title: newRequest.title,
        category: safeStr(newRequest.category, 40),
        compensationType: newRequest.compensationType,
        deadlineLabel: newRequest.deadlineLabel,
        deadlineBucket: newRequest.deadlineBucket,
        summary: newRequest.summary,
        description: cleanDesc,
        requesterName: newRequest.requesterName,
        requesterBadge: safeStr(`${newRequest.requesterDept} • ${newRequest.requesterSem}`, 60),
        requesterAvatar: newRequest.requesterAvatar,
        status: 'awaiting',
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (newRequest.budgetInr !== undefined) {
        fsRequest.budgetInr = newRequest.budgetInr;
      }
      if (payload.attachmentName) {
        fsRequest.attachmentName = safeStr(payload.attachmentName, 180);
      }

      void setDoc(doc(db, 'requests', reqId), fsRequest).catch((err) =>
        surfaceFirestoreFailure(err, OperationType.CREATE, `requests/${reqId}`)
      );

      void setDoc(doc(db, 'notifications', notifId), {
        id: notifId,
        recipientUid: ownerUid,
        kind: 'status',
        textPrefix: safeStr(newNotif.textPrefix, 240),
        highlight: safeStr(newNotif.highlight, 160),
        textSuffix: safeStr(newNotif.textSuffix, 120),
        kindLabel: 'Status Update',
        unread: true,
        actionLabel: 'View',
        actionRoute: 'activities',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((err) =>
        surfaceFirestoreFailure(err, OperationType.CREATE, `notifications/${notifId}`)
      );
    }

    return newRequest;
  };

  const cancelRequest = (requestId: string) => {
    const target = state.requests.find((r) => r.id === requestId);
    setState((prev) => ({
      ...prev,
      requests: prev.requests.filter((r) => r.id !== requestId),
    }));

    const fbUser = firebaseUserRef.current;
    if (fbUser && fbUser.emailVerified && target?.ownerUid === sanitizeId(fbUser.uid)) {
      void deleteDoc(doc(db, 'requests', requestId)).catch((err) =>
        surfaceFirestoreFailure(err, OperationType.DELETE, `requests/${requestId}`)
      );
    }
  };

  const applyToHelp = (requestId: string, note: string) => {
    const req = state.requests.find((r) => r.id === requestId);
    if (!req) return;

    const fbUser = firebaseUserRef.current;
    const helperUid = fbUser && fbUser.emailVerified ? sanitizeId(fbUser.uid) : undefined;
    const existingPendingOffer = state.offers.find(
      (o) =>
        o.requestId === req.id &&
        o.direction === 'outgoing' &&
        o.status === 'Offer Pending' &&
        (!helperUid || !o.helperUid || o.helperUid === helperUid)
    );

    const offerId = existingPendingOffer ? existingPendingOffer.id : `offer_${Date.now()}`;
    const compLabel = req.compensationType === 'paid' ? `₹${req.budgetInr ?? 200}` : 'Voluntary';
    const trimmedNote = safeStr(note, 1000);
    const activeUser = userRef.current;

    const newOffer: PeerOffer = {
      id: offerId,
      requestId: req.id,
      requestTitle: safeStr(req.title, 160),
      requesterUid: req.ownerUid,
      requesterName: safeStr(req.requesterName, 80),
      requesterMeta: `${req.requesterDept} ${req.requesterSem}`,
      helperUid,
      helperName: safeStr(activeUser.name, 80),
      helperMeta: safeStr(`${activeUser.departmentShort} • ${activeUser.semesterShort}`, 60),
      helperAvatar: safeStr(activeUser.avatar, 500, INITIAL_USER.avatar),
      helperRating: `${activeUser.rating.toFixed(1)} ★`,
      direction: 'outgoing',
      compensationLabel: safeStr(compLabel, 40),
      status: 'Offer Pending',
      sentAgo: existingPendingOffer ? 'Updated just now' : 'Sent just now',
      note: trimmedNote,
    };

    const notifId = `notif_${Date.now()}`;
    const newNotif: NotificationItem = {
      id: notifId,
      isFirestore: Boolean(helperUid && req.ownerUid && req.ownerUid !== helperUid),
      kind: 'response',
      actor: activeUser.name,
      textPrefix: existingPendingOffer
        ? `Offer updated for ${req.requesterName} on`
        : `Offer sent to ${req.requesterName} for`,
      highlight: req.title,
      textSuffix: '.',
      timeAgo: 'Just now',
      kindLabel: 'Response Alert',
      unread: false,
      actionLabel: 'View',
      actionRoute: 'activities',
    };

    setState((prev) => ({
      ...prev,
      offers: existingPendingOffer
        ? prev.offers.map((o) =>
            o.id === existingPendingOffer.id
              ? { ...o, note: trimmedNote, sentAgo: 'Updated just now' }
              : o
          )
        : [
            newOffer,
            ...prev.offers.filter(
              (o) => !(o.requestId === req.id && o.direction === 'outgoing')
            ),
          ],
      requests: prev.requests.map((r) =>
        r.id === req.id
          ? {
              ...r,
              status: 'open',
              offersCount: existingPendingOffer
                ? r.offersCount ?? 1
                : prev.offers.some(
                    (o) => o.requestId === req.id && o.direction === 'outgoing'
                  )
                  ? r.offersCount ?? 1
                  : (r.offersCount ?? 0) + 1,
            }
          : r
      ),
      notifications: [newNotif, ...prev.notifications],
    }));

    if (helperUid && req.ownerUid && req.ownerUid !== helperUid) {
      if (existingPendingOffer && existingPendingOffer.helperUid === helperUid) {
        void updateDoc(doc(db, 'offers', existingPendingOffer.id), {
          note: trimmedNote,
          updatedAt: serverTimestamp(),
        }).catch((err) =>
          surfaceFirestoreFailure(err, OperationType.UPDATE, `offers/${existingPendingOffer.id}`)
        );
      } else {
        void setDoc(doc(db, 'offers', offerId), {
          id: offerId,
          requestId: req.id,
          requestTitle: newOffer.requestTitle,
          requesterUid: req.ownerUid,
          requesterName: newOffer.requesterName,
          helperUid,
          helperName: newOffer.helperName,
          helperMeta: newOffer.helperMeta,
          helperAvatar: newOffer.helperAvatar,
          compensationLabel: newOffer.compensationLabel,
          status: 'Offer Pending',
          note: trimmedNote,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch((err) =>
          surfaceFirestoreFailure(err, OperationType.CREATE, `offers/${offerId}`)
        );
      }

      void setDoc(doc(db, 'notifications', notifId), {
        id: notifId,
        recipientUid: helperUid,
        kind: 'response',
        actor: newOffer.helperName,
        textPrefix: safeStr(newNotif.textPrefix, 240),
        highlight: safeStr(newNotif.highlight, 160),
        textSuffix: '.',
        kindLabel: 'Response Alert',
        unread: false,
        actionLabel: 'View',
        actionRoute: 'activities',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((err) =>
        surfaceFirestoreFailure(err, OperationType.CREATE, `notifications/${notifId}`)
      );

      void dispatchCrossUserNotification({
        recipientUid: req.ownerUid,
        kind: 'response',
        actor: newOffer.helperName,
        textPrefix: existingPendingOffer
          ? 'updated their peer offer for'
          : 'offered to help with',
        highlight: newOffer.requestTitle,
        textSuffix: '.',
        kindLabel: 'Response Alert',
        actionLabel: 'Review',
        actionRoute: 'activities',
      });
    }
  };

  const acceptOffer = (offerId: string) => {
    const target = state.offers.find((o) => o.id === offerId);
    if (!target) return;

    const fbUser = firebaseUserRef.current;
    const uid = fbUser && fbUser.emailVerified ? sanitizeId(fbUser.uid) : undefined;
    const actId = `act_${Date.now()}`;
    const notifId = `notif_${Date.now() + 1}`;
    const activeUser = userRef.current;

    const newActivity: ActivityTask = {
      id: actId,
      ownerUid: uid,
      peerUid: target.helperUid,
      title: target.requestTitle,
      peerName: target.helperName,
      peerMeta: target.helperMeta,
      compensationLabel: target.compensationLabel,
      status: 'In Progress',
      scheduleOrDate: 'Offer accepted • Coordinate meetup or online session in chat',
    };

    const newNotif: NotificationItem = {
      id: notifId,
      isFirestore: Boolean(uid && target.requesterUid === uid && target.helperUid && target.status === 'Offer Pending'),
      kind: 'status',
      actor: target.helperName,
      textPrefix: 'offer was accepted for',
      highlight: target.requestTitle,
      textSuffix: '.',
      timeAgo: 'Just now',
      kindLabel: 'Status Update',
      unread: true,
      actionLabel: 'View',
      actionRoute: 'activities',
    };

    setState((prev) => ({
      ...prev,
      offers: prev.offers.map((o) =>
        o.id === offerId ? { ...o, status: 'Accepted' } : o
      ),
      requests: prev.requests.map((r) =>
        r.id === target.requestId ? { ...r, status: 'in-progress' } : r
      ),
      activities: [
        newActivity,
        ...prev.activities.filter(
          (a) => !(a.title === target.requestTitle && a.peerName === target.helperName)
        ),
      ],
      notifications: [newNotif, ...prev.notifications],
    }));

    if (uid && target.requesterUid === uid && target.helperUid && target.status === 'Offer Pending') {
      void updateDoc(doc(db, 'offers', offerId), {
        status: 'Accepted',
        updatedAt: serverTimestamp(),
      }).catch((err) =>
        surfaceFirestoreFailure(err, OperationType.UPDATE, `offers/${offerId}`)
      );

      void updateDoc(doc(db, 'requests', target.requestId), {
        status: 'in-progress',
        updatedAt: serverTimestamp(),
      }).catch((err) =>
        surfaceFirestoreFailure(err, OperationType.UPDATE, `requests/${target.requestId}`)
      );

      void setDoc(doc(db, 'activities', actId), {
        id: actId,
        ownerUid: uid,
        peerUid: target.helperUid,
        title: safeStr(target.requestTitle, 160),
        peerName: safeStr(target.helperName, 80),
        peerMeta: safeStr(target.helperMeta, 60),
        compensationLabel: safeStr(target.compensationLabel, 40),
        status: 'In Progress',
        scheduleOrDate: 'Offer accepted • Coordinate meetup or online session in chat',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((err) =>
        surfaceFirestoreFailure(err, OperationType.CREATE, `activities/${actId}`)
      );

      void setDoc(doc(db, 'notifications', notifId), {
        id: notifId,
        recipientUid: uid,
        kind: 'status',
        actor: safeStr(target.helperName, 80),
        textPrefix: 'offer was accepted for',
        highlight: safeStr(target.requestTitle, 160),
        textSuffix: '.',
        kindLabel: 'Status Update',
        unread: true,
        actionLabel: 'View',
        actionRoute: 'activities',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((err) =>
        surfaceFirestoreFailure(err, OperationType.CREATE, `notifications/${notifId}`)
      );

      void dispatchCrossUserNotification({
        recipientUid: target.helperUid,
        kind: 'status',
        actor: safeStr(activeUser.name, 80),
        textPrefix: 'accepted your offer for',
        highlight: safeStr(target.requestTitle, 160),
        textSuffix: '.',
        kindLabel: 'Status Update',
        actionLabel: 'View',
        actionRoute: 'activities',
      });
    }
  };

  const rejectOffer = (offerId: string) => {
    const target = state.offers.find((o) => o.id === offerId);
    setState((prev) => ({
      ...prev,
      offers: prev.offers.map((o) =>
        o.id === offerId ? { ...o, status: 'Rejected' } : o
      ),
    }));

    const fbUser = firebaseUserRef.current;
    const uid = fbUser && fbUser.emailVerified ? sanitizeId(fbUser.uid) : undefined;
    if (uid && target?.requesterUid === uid && target.status === 'Offer Pending') {
      void updateDoc(doc(db, 'offers', offerId), {
        status: 'Rejected',
        updatedAt: serverTimestamp(),
      }).catch((err) =>
        surfaceFirestoreFailure(err, OperationType.UPDATE, `offers/${offerId}`)
      );

      if (target.helperUid) {
        void dispatchCrossUserNotification({
          recipientUid: target.helperUid,
          kind: 'status',
          actor: safeStr(userRef.current.name, 80),
          textPrefix: 'declined your offer for',
          highlight: safeStr(target.requestTitle, 160),
          textSuffix: '.',
          kindLabel: 'Status Update',
          actionLabel: 'View',
          actionRoute: 'activities',
        });
      }
    }
  };

  const ensureSharedThread = ({
    peer,
    requestId,
    shortTopic,
    requestTopic,
  }: {
    peer: ChatParticipant;
    requestId: string;
    shortTopic: string;
    requestTopic: string;
  }) => {
    const activeUser = userRef.current;
    const fbUser = firebaseUserRef.current;
    const uid = fbUser && fbUser.emailVerified ? sanitizeId(fbUser.uid) : undefined;
    const peerUid = peer.uid ? sanitizeId(peer.uid) : undefined;

    const currentParticipant: ChatParticipant = {
      uid,
      name: activeUser.name,
      email: activeUser.email,
      meta: `${activeUser.departmentShort} • ${activeUser.semesterShort}`,
      avatar: activeUser.avatar,
    };

    // Real Firestore shared 1-to-1 thread when both participants have distinct Firebase UIDs
    if (uid && peerUid && peerUid !== uid) {
      const fsId = firestoreThreadId(uid, peerUid);
      const existingFs = state.threads.find((t) => t.id === fsId);
      if (!existingFs) {
        const cleanThread: ChatThread = {
          id: fsId,
          creatorUid: uid,
          recipientUid: peerUid,
          isFirestore: true,
          peerName: peer.name,
          peerMeta: peer.meta,
          peerAvatar: peer.avatar,
          requestId: sanitizeId(requestId),
          requestTopic,
          shortTopic: safeStr(shortTopic, 120),
          lastTimestamp: 'New',
          unread: false,
          participants: [currentParticipant, peer],
          messages: [],
        };
        setState((prev) => ({
          ...prev,
          threads: mergeThreadIdempotent(prev.threads, cleanThread),
        }));
      }

      if (!threadReadyPromisesRef.current.has(fsId)) {
        const readyPromise = (async () => {
          try {
            const snap = await getDoc(doc(db, 'threads', fsId));
            if (!snap.exists()) {
              await setDoc(doc(db, 'threads', fsId), {
                id: fsId,
                creatorUid: uid,
                recipientUid: peerUid,
                requestId: sanitizeId(requestId),
                shortTopic: safeStr(shortTopic, 120, 'Peer Collaboration'),
                lastTimestamp: 'New',
                creatorName: safeStr(activeUser.name, 80),
                creatorMeta: safeStr(currentParticipant.meta, 60),
                creatorAvatar: safeStr(activeUser.avatar, 500, INITIAL_USER.avatar),
                recipientName: safeStr(peer.name, 80),
                recipientMeta: safeStr(peer.meta, 60),
                recipientAvatar: safeStr(peer.avatar, 500, INITIAL_USER.avatar),
                unreadByCreator: false,
                unreadByRecipient: false,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
          } catch (err) {
            surfaceFirestoreFailure(err, OperationType.WRITE, `threads/${fsId}`);
          } finally {
            threadReadyPromisesRef.current.delete(fsId);
          }
        })();
        threadReadyPromisesRef.current.set(fsId, readyPromise);
      }

      userSelectedThreadRef.current = true;
      navigate('messages', { threadId: fsId });
      return;
    }

    // Fallback to Express + WebSocket real-time threads for campus demo peers
    const existing = state.threads.find(
      (t) =>
        normalizeKey(t.peerName) === normalizeKey(peer.name) ||
        t.id === canonicalThreadId(activeUser.name, peer.name)
    );

    const targetId = existing ? existing.id : canonicalThreadId(activeUser.name, peer.name);

    if (!existing) {
      const cleanThread: ChatThread = {
        id: targetId,
        peerName: peer.name,
        peerMeta: peer.meta,
        peerAvatar: peer.avatar,
        requestId,
        requestTopic,
        shortTopic,
        lastTimestamp: 'New',
        unread: false,
        participants: [currentParticipant, peer],
        messages: [],
      };
      setState((prev) => ({
        ...prev,
        threads: mergeThreadIdempotent(prev.threads, cleanThread),
      }));
    }

    navigate('messages', { threadId: targetId });

    if (typeof fetch !== 'undefined') {
      void fetch('/api/threads/ensure', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentUser: currentParticipant,
          peer,
          requestId,
          shortTopic,
          requestTopic,
        }),
      })
        .then(async (res) => {
          if (!res.ok) return;
          const data = (await res.json()) as { thread?: ChatThread };
          if (!data.thread) return;
          const serverThread = data.thread;
          setState((prev) => ({
            ...prev,
            threads: mergeThreadIdempotent(prev.threads, serverThread),
          }));
          setActiveThreadId(serverThread.id);
        })
        .catch(() => {
          // Ignore network errors and keep local thread
        });
    }
  };

  const openChatWithOfferPeer = (offer: PeerOffer) => {
    const fbUser = firebaseUserRef.current;
    const uid = fbUser && fbUser.emailVerified ? sanitizeId(fbUser.uid) : undefined;
    const peerUid =
      offer.helperUid && offer.helperUid !== uid
        ? offer.helperUid
        : offer.requesterUid && offer.requesterUid !== uid
          ? offer.requesterUid
          : undefined;
    const isPeerRequester = peerUid && peerUid === offer.requesterUid;

    ensureSharedThread({
      peer: {
        uid: peerUid,
        name: isPeerRequester ? offer.requesterName : offer.helperName,
        meta: isPeerRequester ? offer.requesterMeta : offer.helperMeta,
        avatar: offer.helperAvatar,
      },
      requestId: offer.requestId,
      shortTopic: offer.requestTitle,
      requestTopic: `${offer.helperMeta} • Re: ${offer.requestTitle}`,
    });
  };

  const openChatWithPeer = (req: HelpRequest) => {
    const peerMeta = `${req.requesterDept} • ${req.requesterSem}`;
    ensureSharedThread({
      peer: {
        uid: req.ownerUid,
        name: req.requesterName,
        meta: peerMeta,
        avatar: req.requesterAvatar,
      },
      requestId: req.id,
      shortTopic: req.title,
      requestTopic: `${peerMeta} • Re: ${req.title}`,
    });
  };

  const openChatByPeerName = (
    peerName: string,
    peerMeta = 'BCET Student',
    requestId = 'req-general',
    title = 'Peer Collaboration'
  ) => {
    const fbUser = firebaseUserRef.current;
    const uid = fbUser && fbUser.emailVerified ? sanitizeId(fbUser.uid) : undefined;
    const peerKey = normalizeKey(peerName);
    const titleKey = normalizeKey(title);

    const matchedActivity =
      state.activities.find(
        (a) => normalizeKey(a.peerName) === peerKey && normalizeKey(a.title) === titleKey
      ) ||
      state.activities.find((a) => normalizeKey(a.peerName) === peerKey) ||
      state.activities.find((a) => normalizeKey(a.title) === titleKey);

    const matchedReq = state.requests.find(
      (r) =>
        (normalizeKey(r.requesterName) === peerKey || normalizeKey(r.title) === titleKey) &&
        r.ownerUid &&
        r.ownerUid !== uid
    );
    const matchedThread = state.threads.find((t) => normalizeKey(t.peerName) === peerKey);
    const matchedOffer = state.offers.find(
      (o) =>
        (normalizeKey(o.helperName) === peerKey && o.helperUid && o.helperUid !== uid) ||
        (normalizeKey(o.requesterName) === peerKey && o.requesterUid && o.requesterUid !== uid) ||
        (normalizeKey(o.requestTitle) === titleKey &&
          ((o.helperUid && o.helperUid !== uid) || (o.requesterUid && o.requesterUid !== uid)))
    );

    const activityPeerUid = matchedActivity
      ? matchedActivity.ownerUid && matchedActivity.ownerUid !== uid
        ? matchedActivity.ownerUid
        : matchedActivity.peerUid && matchedActivity.peerUid !== uid
          ? matchedActivity.peerUid
          : undefined
      : undefined;

    const threadPeerUid = matchedThread
      ? matchedThread.creatorUid && matchedThread.creatorUid !== uid
        ? matchedThread.creatorUid
        : matchedThread.recipientUid && matchedThread.recipientUid !== uid
          ? matchedThread.recipientUid
          : undefined
      : undefined;

    const offerPeerUid = matchedOffer
      ? matchedOffer.helperUid && matchedOffer.helperUid !== uid && normalizeKey(matchedOffer.helperName) === peerKey
        ? matchedOffer.helperUid
        : matchedOffer.requesterUid && matchedOffer.requesterUid !== uid
          ? matchedOffer.requesterUid
          : matchedOffer.helperUid && matchedOffer.helperUid !== uid
            ? matchedOffer.helperUid
            : undefined
      : undefined;

    const peerUid = activityPeerUid || threadPeerUid || matchedReq?.ownerUid || offerPeerUid;
    const avatar =
      matchedThread?.peerAvatar ||
      matchedReq?.requesterAvatar ||
      matchedOffer?.helperAvatar ||
      INITIAL_USER.avatar;

    ensureSharedThread({
      peer: {
        uid: peerUid,
        name: peerName,
        meta: peerMeta,
        avatar,
      },
      requestId: matchedReq?.id || matchedOffer?.requestId || requestId,
      shortTopic: title,
      requestTopic: `${peerMeta} • Re: ${title}`,
    });
  };

  const sendMessage = (threadId: string, text: string, attachmentName?: string) => {
    const clean = safeStr(text, 2000);
    if (!clean && !attachmentName) return;

    const msgId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const nowTime = new Date().toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    });
    const activeUser = userRef.current;
    const fbUser = firebaseUserRef.current;
    const targetThread = state.threads.find((t) => t.id === threadId);
    const finalText = clean || `Attached file: ${safeStr(attachmentName, 180)}`;

    setState((prev) => ({
      ...prev,
      threads: prev.threads.map((t) =>
        t.id === threadId
          ? {
              ...t,
              lastTimestamp: nowTime,
              unread: false,
              messages: [
                ...t.messages,
                {
                  id: msgId,
                  sender: 'me',
                  senderUid: fbUser?.uid,
                  senderName: activeUser.name,
                  senderEmail: activeUser.email,
                  text: finalText,
                  timestamp: nowTime,
                  createdAt: new Date().toISOString(),
                  attachmentName,
                },
              ],
            }
          : t
      ),
    }));

    if (targetThread?.isFirestore && fbUser && fbUser.emailVerified) {
      const uid = sanitizeId(fbUser.uid);
      const msgDoc: Record<string, unknown> = {
        id: msgId,
        senderUid: uid,
        senderName: safeStr(activeUser.name, 80),
        text: finalText,
        timestamp: safeStr(nowTime, 40),
        createdAt: serverTimestamp(),
      };
      if (attachmentName) {
        msgDoc.attachmentName = safeStr(attachmentName, 180);
      }

      void (async () => {
        const pendingReady = threadReadyPromisesRef.current.get(threadId);
        if (pendingReady) {
          await pendingReady;
        } else {
          try {
            const parentSnap = await getDoc(doc(db, 'threads', threadId));
            if (!parentSnap.exists() && targetThread.creatorUid && targetThread.recipientUid) {
              await setDoc(doc(db, 'threads', threadId), {
                id: threadId,
                creatorUid: targetThread.creatorUid,
                recipientUid: targetThread.recipientUid,
                requestId: sanitizeId(targetThread.requestId || 'req_general'),
                shortTopic: safeStr(targetThread.shortTopic, 120, 'Peer Collaboration'),
                lastTimestamp: safeStr(nowTime, 40),
                creatorName: safeStr(activeUser.name, 80),
                creatorMeta: safeStr(
                  `${activeUser.departmentShort} • ${activeUser.semesterShort}`,
                  60
                ),
                creatorAvatar: safeStr(activeUser.avatar, 500, INITIAL_USER.avatar),
                recipientName: safeStr(targetThread.peerName, 80),
                recipientMeta: safeStr(targetThread.peerMeta, 60),
                recipientAvatar: safeStr(targetThread.peerAvatar, 500, INITIAL_USER.avatar),
                unreadByCreator: false,
                unreadByRecipient: true,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
          } catch (err) {
            surfaceFirestoreFailure(err, OperationType.WRITE, `threads/${threadId}`);
            return;
          }
        }

        try {
          await setDoc(doc(db, 'threads', threadId, 'messages', msgId), msgDoc);
        } catch (err) {
          surfaceFirestoreFailure(
            err,
            OperationType.CREATE,
            `threads/${threadId}/messages/${msgId}`
          );
          return;
        }

        const isCreator = targetThread.creatorUid === uid;
        try {
          await updateDoc(doc(db, 'threads', threadId), {
            lastTimestamp: safeStr(nowTime, 40),
            unreadByCreator: isCreator ? false : true,
            unreadByRecipient: isCreator ? true : false,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          surfaceFirestoreFailure(err, OperationType.UPDATE, `threads/${threadId}`);
        }

        const peerUid =
          targetThread.creatorUid === uid ? targetThread.recipientUid : targetThread.creatorUid;
        if (peerUid && peerUid !== uid) {
          void dispatchCrossUserNotification({
            recipientUid: peerUid,
            kind: 'message',
            actor: safeStr(activeUser.name, 80),
            textPrefix: 'sent you a message about',
            highlight: safeStr(targetThread.shortTopic, 160),
            textSuffix: '.',
            kindLabel: 'Message Alert',
            actionLabel: 'Reply',
            actionRoute: 'messages',
          });
        }
      })();
      return;
    }

    if (typeof fetch !== 'undefined') {
      void fetch(`/api/threads/${encodeURIComponent(threadId)}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: msgId,
          senderName: activeUser.name,
          senderEmail: activeUser.email,
          text: clean,
          attachmentName,
        }),
      })
        .then(async (res) => {
          if (!res.ok) return;
          const data = (await res.json()) as { thread?: ChatThread };
          if (!data.thread) return;
          const serverThread = data.thread;
          setState((prev) => ({
            ...prev,
            threads: mergeThreadIdempotent(prev.threads, {
              ...serverThread,
              unread: false,
            }),
          }));
        })
        .catch(() => {
          // Keep optimistic message locally
        });
    }
  };

  const markActivityComplete = (activityId: string) => {
    const target = state.activities.find((a) => a.id === activityId);
    setState((prev) => ({
      ...prev,
      activities: prev.activities.map((a) =>
        a.id === activityId
          ? {
              ...a,
              status: 'Completed',
              scheduleOrDate: 'Completed Today',
              ratingLabel: 'Pending review',
            }
          : a
      ),
      user: {
        ...prev.user,
        completedHelp: prev.user.completedHelp + 1,
      },
    }));

    const fbUser = firebaseUserRef.current;
    if (fbUser && fbUser.emailVerified) {
      const uid = sanitizeId(fbUser.uid);
      if (target && (target.ownerUid === uid || target.peerUid === uid)) {
        void updateDoc(doc(db, 'activities', activityId), {
          status: 'Completed',
          scheduleOrDate: 'Completed Today',
          ratingLabel: 'Pending review',
          updatedAt: serverTimestamp(),
        }).catch((err) =>
          surfaceFirestoreFailure(err, OperationType.UPDATE, `activities/${activityId}`)
        );
      }
      void updateDoc(doc(db, 'users', uid), {
        completedHelp: increment(1),
        updatedAt: serverTimestamp(),
      }).catch((err) =>
        surfaceFirestoreFailure(err, OperationType.UPDATE, `users/${uid}`)
      );
    }
  };

  const markAllNotificationsRead = () => {
    const unreadFirestoreIds = state.notifications
      .filter((n) => n.unread && n.isFirestore)
      .map((n) => n.id);
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, unread: false })),
    }));

    const fbUser = firebaseUserRef.current;
    if (fbUser && fbUser.emailVerified) {
      unreadFirestoreIds.forEach((id) => {
        void updateDoc(doc(db, 'notifications', id), {
          unread: false,
          updatedAt: serverTimestamp(),
        }).catch((err) =>
          surfaceFirestoreFailure(err, OperationType.UPDATE, `notifications/${id}`)
        );
      });
    }
  };

  const markNotificationRead = (id: string) => {
    const target = state.notifications.find((n) => n.id === id);
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === id ? { ...n, unread: false } : n
      ),
    }));

    const fbUser = firebaseUserRef.current;
    if (fbUser && fbUser.emailVerified && target?.isFirestore) {
      void updateDoc(doc(db, 'notifications', id), {
        unread: false,
        updatedAt: serverTimestamp(),
      }).catch((err) =>
        surfaceFirestoreFailure(err, OperationType.UPDATE, `notifications/${id}`)
      );
    }
  };

  const submitReview = (taskLabel: string, rating: string, comment: string) => {
    const revId = `rev_${Date.now()}`;
    const ratingMatch = rating.match(/\d/);
    const ratingNum = ratingMatch ? `${ratingMatch[0]}.0 ★` : '5.0 ★';
    const peerMatch = taskLabel.match(/\(([^)]+)\)/);
    const reviewerName = peerMatch ? peerMatch[1] : 'BCET Peer';
    const cleanComment = safeStr(comment, 1000, 'Great peer help session!');

    const newReview: PeerReview = {
      id: revId,
      reviewerName: safeStr(state.user.name, 80),
      reviewerMeta: safeStr(`${state.user.departmentShort} ${state.user.semesterShort} • Re: ${reviewerName}`, 120),
      reviewerAvatar: safeStr(state.user.avatar, 500, INITIAL_USER.avatar),
      date: '12 Dec 2026',
      rating: safeStr(ratingNum, 15),
      comment: cleanComment,
    };

    setState((prev) => ({
      ...prev,
      reviews: [newReview, ...prev.reviews],
      user: {
        ...prev.user,
        reviewCount: prev.user.reviewCount + 1,
      },
    }));

    const fbUser = firebaseUserRef.current;
    if (fbUser && fbUser.emailVerified) {
      const uid = sanitizeId(fbUser.uid);
      void setDoc(doc(db, 'reviews', revId), {
        id: revId,
        reviewerUid: uid,
        reviewerName: newReview.reviewerName,
        reviewerMeta: newReview.reviewerMeta,
        reviewerAvatar: newReview.reviewerAvatar,
        date: newReview.date,
        rating: newReview.rating,
        comment: cleanComment,
        isPublic: true,
        createdAt: serverTimestamp(),
      }).catch((err) =>
        surfaceFirestoreFailure(err, OperationType.CREATE, `reviews/${revId}`)
      );

      void updateDoc(doc(db, 'users', uid), {
        reviewCount: increment(1),
        updatedAt: serverTimestamp(),
      }).catch((err) =>
        surfaceFirestoreFailure(err, OperationType.UPDATE, `users/${uid}`)
      );
    }
  };

  const submitSafetyReport = (reason: string, details: string): SafetyReport => {
    const fbUser = firebaseUserRef.current;
    const reporterUid = fbUser && fbUser.emailVerified ? sanitizeId(fbUser.uid) : undefined;
    const reportId = `rep_${Date.now()}`;
    const cleanReason = safeStr(reason, 100, 'Academic integrity violation');
    const cleanDetails = safeStr(details, 2000, 'Reported issue');
    const reporterName = safeStr(userRef.current.name, 80, 'BCET Student');

    const newReport: SafetyReport = {
      id: reportId,
      reporterUid,
      reporterName,
      reason: cleanReason,
      details: cleanDetails,
      status: 'submitted',
      createdAt: 'Just now',
    };

    setState((prev) => ({
      ...prev,
      safetyReports: [newReport, ...prev.safetyReports],
    }));

    if (reporterUid) {
      void setDoc(doc(db, 'safetyReports', reportId), {
        id: reportId,
        reporterUid,
        reporterName,
        reason: cleanReason,
        details: cleanDetails,
        status: 'submitted',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((err) =>
        surfaceFirestoreFailure(err, OperationType.CREATE, `safetyReports/${reportId}`)
      );
    }

    return newReport;
  };

  const blockPeer = (peerName: string) => {
    const currentBlocked = blockedPeersRef.current;
    const nextBlocked = currentBlocked.includes(peerName)
      ? currentBlocked
      : [...currentBlocked, peerName].slice(0, 50);
    blockedPeersRef.current = nextBlocked;

    setState((prev) => ({
      ...prev,
      blockedPeers: nextBlocked,
    }));

    const fbUser = firebaseUserRef.current;
    if (fbUser && fbUser.emailVerified) {
      const uid = sanitizeId(fbUser.uid);
      void updateDoc(doc(db, 'users', uid, 'private', 'info'), {
        blockedPeers: nextBlocked,
        updatedAt: serverTimestamp(),
      }).catch((err) =>
        surfaceFirestoreFailure(err, OperationType.UPDATE, `users/${uid}/private/info`)
      );
    }
  };

  const unreadMessagesCount = useMemo(
    () => state.threads.filter((t) => t.unread).length,
    [state.threads]
  );

  const unreadNotificationsCount = useMemo(
    () => state.notifications.filter((n) => n.unread).length,
    [state.notifications]
  );

  const value: PeerBridgeContextValue = {
    ...state,
    route,
    selectedRequestId,
    activeThreadId,
    exploreCategoryFilter,
    unreadMessagesCount,
    unreadNotificationsCount,
    canGoBack: historyStack.length > 1,
    firebaseUser,
    authReady,
    authBusy,
    authError,
    authErrorDetail,
    signInWithGoogle,
    signInWithGoogleRedirect,
    signOutFirebase,
    clearAuthError,
    navigate,
    goBack,
    setActiveThreadId: (id: string) => {
      userSelectedThreadRef.current = true;
      setActiveThreadId(id);
      markThreadRead(id);
    },
    setExploreCategoryFilter,
    updateUserProfile,
    postRequest,
    cancelRequest,
    applyToHelp,
    acceptOffer,
    rejectOffer,
    openChatWithPeer,
    openChatWithOfferPeer,
    openChatByPeerName,
    markThreadRead,
    sendMessage,
    markActivityComplete,
    markAllNotificationsRead,
    markNotificationRead,
    submitReview,
    submitSafetyReport,
    blockPeer,
  };

  return <PeerBridgeContext.Provider value={value}>{children}</PeerBridgeContext.Provider>;
}

export function usePeerBridge() {
  const ctx = useContext(PeerBridgeContext);
  if (!ctx) {
    throw new Error('usePeerBridge must be used within PeerBridgeProvider');
  }
  return ctx;
}
