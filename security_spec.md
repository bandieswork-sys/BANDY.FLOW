# Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections (`boards`, `cards`, `connections`, `tags`, `media`) belongs strictly to the authenticated, email-verified user whose `request.auth.uid == userId`.
2. Subcollection documents (`boards`, `cards`, `connections`, `tags`, `media`) require the parent `/users/{userId}` document to exist (`exists()` / `get()` Master Gate) and must carry `ownerId == request.auth.uid`.
3. `ownerId`, `id`, and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
4. All string and list fields have strict `.size()` limits matching `firebase-blueprint.json`; no shadow/ghost fields are accepted (`hasOnly`).
5. PII (`email`, `displayName`, `photoURL`) on `/users/{userId}` is never readable by anyone other than the owner (`request.auth.uid == userId`).
6. All `allow list` rules evaluate `resource.data.ownerId == request.auth.uid` without calling `get()` or `exists()`.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read/write**: Read `/users/userA/boards/b1` with `auth == null`.
2. **Cross-user read (PII leak)**: User B attempts `get` on `/users/userA`.
3. **Cross-user list**: User B attempts `list` on `/users/userA/cards`.
4. **Identity spoofing**: User A creates `/users/userA/boards/b1` with `ownerId: "userB"`.
5. **Unverified email write**: User A with `email_verified: false` attempts `create` on `/users/userA/tags/t1`.
6. **Shadow / ghost field on create**: User A creates `/users/userA/tags/t1` with extra field `isAdmin: true`.
7. **Shadow / ghost field on update**: User A updates `/users/userA` with extra field `role: "admin"`.
8. **Immutable field mutation**: User A updates `/users/userA/cards/c1` changing `ownerId` or `createdAt`.
9. **Client-forged timestamp**: User A creates `/users/userA/boards/b1` with `createdAt: Timestamp(2020-01-01)` instead of `request.time`.
10. **Path ID poisoning**: User A attempts write to `/users/userA/cards/bad$id/..` or a 200-char ID.
11. **Oversized payload / Denial of Wallet**: User A writes `/users/userA/media/m1` with `dataUrl` > 750,000 chars or `tagIds` > 20 items.
12. **Orphaned subcollection write**: User A writes `/users/userA/cards/c1` before `/users/userA` profile exists (or referencing missing owner).
