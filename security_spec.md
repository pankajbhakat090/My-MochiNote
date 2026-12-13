# MochiNote Security Specification (Phase 0: Payload-First Security TDD)

## 1. Data Invariants
1. **Strict Single-Owner Isolation**: Every document in `/users/{userId}/settings/{settingId}`, `/users/{userId}/notes/{noteId}`, and `/users/{userId}/moods/{moodDate}` MUST belong to `userId == request.auth.uid`, require `request.auth.token.email_verified == true`, and match `data.ownerId == request.auth.uid`. No user may read, list, create, update, or delete another user's private journal, mood entries, or passcode hash.
2. **No Shadow Fields**: Every create enforces `keys().hasAll(...) && keys().hasOnly(...)`, and every update enforces `affectedKeys().hasOnly(...)` per explicit action branch.
3. **Immutability & Temporal Integrity**: `ownerId`, `createdAt`, and `MoodEntry.date` are immutable after creation. `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
4. **Bounded Payloads (Denial-of-Wallet Guard)**: Every string has a strict `.size()` upper bound (`title <= 160`, `content <= 20000`, `reflection <= 600`, `notebookName <= 60`, `passcodeHash <= 128`, `passcodeSalt <= 64`, `stickerId <= 64`), every array is bounded (`stickers <= 20`, `checklist <= 40`, `factors <= 8`), and every document ID matches `isValidId()`.
5. **Passcode Integrity**: When `passcodeEnabled == true`, both `passcodeHash` (64 hex chars) and `passcodeSalt` (16-64 chars) MUST be non-empty strings. Plaintext 4-digit passcodes are never persisted.
6. **Secure List Queries**: `allow list` on `/users/{userId}/notes` and `/users/{userId}/moods` explicitly checks `isVerifiedOwner(userId) && resource.data.ownerId == request.auth.uid`. `/users/{userId}/settings` forbids `list` entirely (`get` only on `preferences`).

## 2. The "Dirty Dozen" Adversarial Payloads (All MUST Return PERMISSION_DENIED)
1. **Cross-User Note Read**: Authenticated User B calls `get(/users/userA/notes/note1)`.
2. **Unverified Email Write**: Authenticated User A with `email_verified: false` creates `/users/userA/notes/note1`.
3. **Owner Spoofing on Create**: User A creates `/users/userA/notes/note1` with `ownerId: "userB"`.
4. **Shadow Field Injection (Ghost Field)**: User A creates or updates a note with an extra field `isAdmin: true`.
5. **Immutable `createdAt` Tampering**: User A updates `/users/userA/notes/note1` with a backdated `createdAt`.
6. **Client-Forged `updatedAt` Timestamp**: User A updates a note with a hardcoded past timestamp instead of `request.time`.
7. **Oversized Content Poisoning**: User A writes a note with `content` length > 20,000 characters.
8. **Sticker Array Overflow**: User A writes a note with 21 sticker items (> 20 limit).
9. **ID Poisoning**: User A writes to `/users/userA/notes/bad$id/with*junk` or an ID > 128 chars.
10. **Invalid Mood Date Key Mismatch**: User A creates `/users/userA/moods/2026-12-13` with `date: "2026-01-01"`.
11. **Invalid Passcode Enablement**: User A sets `passcodeEnabled: true` with empty `passcodeHash: ""`.
12. **Settings Collection Enumeration**: User A calls `list(/users/userA/settings)` or accesses a setting ID other than `preferences`.
