# MY LIFE OS — Security Specification (Phase 0 TDD)

## 1. Core Data Invariants
1. **Strict Ownership Isolation**: Every personal record in every collection (`users`, `subjects`, `lessons`, `materials`, `studySessions`, `skills`, `skillResources`, `transactions`, `budgets`, `savingsGoals`, `debts`, `healthRecords`, `healthMeasurements`, `prayerLogs`, `quranLogs`, `adhkarLogs`, `tasks`, `habits`, `goals`, `journalEntries`, `people`, `memories`, `aiConversations`, `aiApprovals`, `notifications`, `feedbackLogs`) belongs to exactly one `ownerId == request.auth.uid`.
2. **Email Verification Gate**: All authenticated reads and writes require `request.auth != null && request.auth.token.email_verified == true`.
3. **Immutable Ownership & Creation Timestamp**: On updates, `ownerId` and `createdAt` can never be reassigned (`incoming().ownerId == existing().ownerId && incoming().createdAt == existing().createdAt`).
4. **Temporal Integrity**: `createdAt == request.time` on document creation; `updatedAt == request.time` on document updates.
5. **PII & Health Isolation**: `users/{userId}` disallows `list` queries and restricts `get`/`create`/`update`/`delete` solely to `request.auth.uid == userId`. Health records and life memories are strictly owner-only.
6. **Path ID & Payload Boundedness**: All document IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), all strings enforce explicit `.size()` caps, and all arrays enforce `.size() <= MAX`.

## 2. "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Cross-User Read (`get`)**: User B tries to read `/healthRecords/record_user_a`.
2. **Blanket List Scrape (`list`)**: User B executes `collection(db, 'transactions')` without `where('ownerId', '==', uidB)`.
3. **User Directory Enumeration (`list`)**: Any authenticated user attempts `getDocs(collection(db, 'users'))`.
4. **Identity Spoofing on Create**: User A creates `/tasks/t1` with `ownerId: "user_b_uid"`.
5. **Ownership Hijack on Update**: User A updates `/goals/g1` changing `ownerId` to `"user_b_uid"`.
6. **Shadow / Ghost Field Injection**: User A creates `/transactions/tx1` with extra undeclared field `isAdminApproved: true`.
7. **Unverified Email Bypass**: Authenticated token with `email_verified: false` attempts write to `/subjects/s1`.
8. **ID Poisoning**: User A attempts `setDoc(doc(db, 'tasks', '../../evil/path'), ...)` or a 500-char ID.
9. **Client Timestamp Forgery**: User A creates `/habits/h1` with `createdAt: Timestamp(2099-01-01)` instead of `serverTimestamp()`.
10. **Denial-of-Wallet Oversized String**: User A writes a 200KB string into `title` on `/subjects/s1`.
11. **Unbounded Array Injection**: User A writes 100 items into `completedDates` or `tags` beyond `MAX`.
12. **Terminal State Tampering on AI Approval**: User A attempts to mutate `status: 'executed'` back to `'pending'` or alter `actionType` after execution.
