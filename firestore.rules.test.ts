/**
 * PeerBridge Firestore Rules Adversarial Test Specification (Dirty Dozen)
 * Documents expected PERMISSION_DENIED outcomes against firestore.rules.
 */
export interface DirtyDozenCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  actorUid: string;
  emailVerified: boolean;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Identity Spoofing on Request Create',
    collectionPath: 'requests/req-spoof',
    operation: 'create',
    actorUid: 'uid_a',
    emailVerified: true,
    payload: { id: 'req-spoof', ownerUid: 'uid_b', title: 'Spoofed Request' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Shadow Field Injection on Profile Update',
    collectionPath: 'users/uid_a',
    operation: 'update',
    actorUid: 'uid_a',
    emailVerified: true,
    payload: { isAdmin: true, role: 'admin' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified Email Write Blocked',
    collectionPath: 'requests/req-unverified',
    operation: 'create',
    actorUid: 'uid_a',
    emailVerified: false,
    payload: { id: 'req-unverified', ownerUid: 'uid_a', title: 'Unverified Post' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'PII Cross-Read Blocked',
    collectionPath: 'users/uid_a/private/info',
    operation: 'get',
    actorUid: 'uid_b',
    emailVerified: true,
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Orphan Offer Referencing Missing Request',
    collectionPath: 'offers/offer-orphan',
    operation: 'create',
    actorUid: 'uid_a',
    emailVerified: true,
    payload: { id: 'offer-orphan', requestId: 'nonexistent-req', helperUid: 'uid_a', requesterUid: 'uid_b' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Offer Requester Spoofing',
    collectionPath: 'offers/offer-req-spoof',
    operation: 'create',
    actorUid: 'uid_a',
    emailVerified: true,
    payload: { id: 'offer-req-spoof', requestId: 'req-real-b', helperUid: 'uid_a', requesterUid: 'uid_a' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Terminal Offer State Reversal (Rejected -> Accepted)',
    collectionPath: 'offers/offer-rejected',
    operation: 'update',
    actorUid: 'uid_b',
    emailVerified: true,
    payload: { status: 'Accepted' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Helper Self-Accept Privilege Escalation',
    collectionPath: 'offers/offer-pending',
    operation: 'update',
    actorUid: 'uid_a',
    emailVerified: true,
    payload: { status: 'Accepted' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Unauthorized Third-Party Message Read/Write',
    collectionPath: 'threads/thread-ab/messages/msg-intruder',
    operation: 'create',
    actorUid: 'uid_c',
    emailVerified: true,
    payload: { id: 'msg-intruder', senderUid: 'uid_c', text: 'Intrusion' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Path Variable ID Poisoning',
    collectionPath: `requests/${'x'.repeat(200)}`,
    operation: 'create',
    actorUid: 'uid_a',
    emailVerified: true,
    payload: { id: 'x'.repeat(200), ownerUid: 'uid_a' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Client Timestamp Forgery',
    collectionPath: 'threads/thread-ab/messages/msg-backdated',
    operation: 'create',
    actorUid: 'uid_a',
    emailVerified: true,
    payload: { id: 'msg-backdated', senderUid: 'uid_a', createdAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Unauthorized Blanket Notification List',
    collectionPath: 'notifications',
    operation: 'list',
    actorUid: 'uid_b',
    emailVerified: true,
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 13,
    name: 'Safety Report Cross-Read Blocked',
    collectionPath: 'safetyReports/rep_a',
    operation: 'get',
    actorUid: 'uid_b',
    emailVerified: true,
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 14,
    name: 'Safety Report Status Escalation on Create Blocked',
    collectionPath: 'safetyReports/rep_spoof',
    operation: 'create',
    actorUid: 'uid_a',
    emailVerified: true,
    payload: { id: 'rep_spoof', reporterUid: 'uid_a', status: 'resolved' },
    expectedResult: 'PERMISSION_DENIED',
  },
];
