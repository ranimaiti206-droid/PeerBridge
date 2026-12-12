# PeerBridge Security Specification & Dirty Dozen Audit

## 1. Data Invariants

1. **Identity Integrity**: Every owned document (`UserProfile`, `UserPrivateInfo`, `HelpRequest.ownerUid`, `PeerOffer.helperUid`, `ActivityTask.ownerUid`, `ChatThread.creatorUid`, `ChatMessage.senderUid`, `NotificationItem.recipientUid`, `PeerReview.reviewerUid`, `SafetyReport.reporterUid`) MUST match `request.auth.uid` on creation and remain immutable on update.
2. **PII Isolation (Split Collection)**: Email addresses, student roll numbers, and blocked-peer lists live strictly in `/users/{userId}/private/info` and are readable/writable ONLY by `request.auth.uid == userId`.
3. **Verified Identity Gate**: All writes require `request.auth != null && request.auth.token.email_verified == true`.
4. **Relational Referential Integrity**: Every `PeerOffer` MUST reference an existing `/requests/{requestId}` document whose `ownerUid` matches `requesterUid`. Every `/threads/{threadId}/messages/{messageId}` write MUST pass the Master Gate checking `creatorUid` or `recipientUid` on parent `/threads/{threadId}`.
5. **Terminal State Locking & Action-Based Updates**:
   - Completed `HelpRequest` (`status == 'completed'`) and `ActivityTask` (`status == 'Completed'`) cannot be modified further.
   - `PeerOffer` status `'Rejected'` or `'Completed'` cannot be reopened or re-accepted.
   - Only `requesterUid` can accept/reject a pending offer (`affectedKeys().hasOnly(['status', 'updatedAt'])`); only `helperUid` can update the short `note` while `Offer Pending`.
   - `ChatMessage` and `SafetyReport` documents are strictly append-only (no client update or delete); `SafetyReport` initial status must be `'submitted'`, and reads/lists are restricted to `reporterUid == request.auth.uid`.
6. **Temporal Integrity & Bounded Payloads**: `createdAt` and `updatedAt` must equal `request.time`; every ID matches `^[a-zA-Z0-9_\-]+$` (<= 128 chars); every string and bounded array has explicit `.size()` bounds.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)

1. **Identity Spoofing on Request Create**: Authenticated user (`uid_a`) sends `POST /requests/req-1` with `ownerUid: "uid_b"`.
2. **Ghost / Shadow Field on Profile Update**: User (`uid_a`) updates `/users/uid_a` adding an undeclared ghost field `isAdmin: true` or `role: "superadmin"`.
3. **Unverified Email Write**: User with `email_verified: false` attempts to create `/requests/req-2`.
4. **PII Cross-Read**: Authenticated user (`uid_b`) attempts `GET /users/uid_a/private/info` to scrape `uid_a`'s email and roll number.
5. **Offer Referential Orphan**: User (`uid_a`) creates `/offers/offer-orphan` pointing to non-existent `requestId: "missing-req"`.
6. **Offer Requester Spoofing**: User (`uid_a`) creates `/offers/offer-spoof` for `req-real` (owned by `uid_b`), setting `requesterUid: "uid_c"` or `"uid_a"` instead of the actual `ownerUid` (`uid_b`).
7. **Offer Terminal State Reversal**: User (`uid_b`) attempts to change a `'Rejected'` offer back to `'Accepted'`.
8. **Helper Self-Accept Privilege Escalation**: Helper (`uid_a`) attempts `UPDATE /offers/offer-1` with `{ status: "Accepted", updatedAt: serverTimestamp() }`.
9. **Unauthorized Chat Eavesdrop / Injection**: Third-party user (`uid_c`) attempts `GET` or `CREATE` in `/threads/thread-ab/messages/msg-1` where `creatorUid == uid_a` and `recipientUid == uid_b`.
10. **Path Variable ID Poisoning**: User attempts to write `/requests/` with a 300-character ID or invalid characters (`../etc/passwd`).
11. **Timestamp Forgery**: User attempts to create `/threads/thread-ab/messages/msg-2` with backdated client `createdAt` instead of `request.time`.
12. **Blanket List Query Scraping**: Non-participant attempts to list `/notifications`, `/offers`, or `/safetyReports` where `resource.data` ownership does not match `request.auth.uid`.
13. **Safety Report Cross-Read & Status Forgery**: User (`uid_b`) attempts `GET /safetyReports/rep-a` (owned by `uid_a`), or user (`uid_a`) creates a report with `status: "resolved"`.
