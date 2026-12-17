# Security Specification & Red-Team Verification for JD Studio

## 1. Data Invariants
1. A `PrivateVault` document at `/private_vaults/{vaultId}` cannot be created without a verified Firebase Auth user (`request.auth.token.email_verified == true`), matching `ownerUid == request.auth.uid`, strict key allowlisting, valid ID regex (`^[a-zA-Z0-9_-]+$`), valid bounds, and server timestamps (`request.time`).
2. `PrivateVault.id`, `PrivateVault.ownerUid`, and `PrivateVault.createdAt` are immutable after creation.
3. Unauthenticated users or non-owners can search/read only `isSearchable == true` directory entries and download encrypted `chunks` (which remain client-side AES-GCM-256 encrypted and unreadable without the creator's password).
4. Only the authenticated verified owner (`ownerUid == request.auth.uid`) or verified creator (`jonascapo283@gmail.com`) can update a `PrivateVault` (preserving immutable `id`, `ownerUid`, `createdAt`), write/delete its `chunks` subcollection, or delete a `PrivateVault`.
5. `PrivateVaultChunk` documents enforce parent existence (`exists(...)`), parent ownership or verified creator (`get(...).data.ownerUid == request.auth.uid || isCreator()`), matching `ownerUid == parent.ownerUid`, bounded `data` size (`<= 700000`), and `vaultId == parent {vaultId}`.
6. `PrivateVaultCreatorAccess` documents at `/private_vaults/{vaultId}/creator_access/key` can NEVER be listed (`allow list: if false`) and can ONLY be read or written by the verified `ownerUid` or verified creator (`jonascapo283@gmail.com`), preserving parent `ownerUid`.
7. `ThemeToken` documents at `/theme_tokens/{tokenId}` and `ClaimableCode` documents at `/claimable_codes/{codeKey}` can ONLY be listed, created, updated, or deleted by the verified creator (`request.auth.token.email_verified == true && request.auth.token.email == 'jonascapo283@gmail.com'`).
8. Non-creator clients can never `list` `/claimable_codes` or read `/theme_tokens`; they may only `get` `/claimable_codes/{codeKey}` by exact secret token code (containing zero PII).
9. `UserUnlockedTheme` documents at `/users/{userId}/unlocked_themes/{themeId}` can only be read/written by `request.auth.uid == userId` with verified email, and writes strictly verify in Firestore Rules that `claimable_codes/{claimedCode}` exists, has `active == true`, and matches `themeId`.
10. `CommunityInvite` documents at `/community_invites/{inviteId}` can only be created, updated, deleted, or listed when unpublished by the verified creator (`jonascapo283@gmail.com`). Public clients may only `get` or `list` invites where `published == true`.
11. `CommunityPost` documents at `/community_posts/{postId}` can only be created by verified authenticated users (`request.auth.token.email_verified == true`) with `creatorUid == request.auth.uid`, `published == false` (staged until all chunks are uploaded, then flipped to `true` by the owner), `likesCount == 0`, `savesCount == 0`, strict key allowlisting, valid ID regex (`^[a-zA-Z0-9_-]+$`), valid bounds, and server timestamps (`request.time`).
12. `CommunityPost` immutable fields (`id`, `creatorUid`, `createdAt`) cannot be modified after creation. Only the verified owner can edit `title` and `description`. Any verified user can adjust `likesCount` or `savesCount` by strictly `+1` or `-1` **only** when atomically creating or deleting their own `/users/{request.auth.uid}/liked_posts/{postId}` or `/users/{request.auth.uid}/saved_posts/{postId}` record (`exists` / `existsAfter` + `getAfter`).
13. `CommunityPostChunk` documents at `/community_posts/{postId}/chunks/{chunkId}` require an existing parent `CommunityPost`, `postId == {postId}`, `creatorUid == parent.creatorUid == request.auth.uid`, numeric `chunkIndex` (`0..24`), and bounded `data.size() <= 650000`. Chunks are immutable (no updates) and can only be deleted by the post creator or verified app creator.
14. `UserLikedPost` (`/users/{userId}/liked_posts/{postId}`) and `UserSavedPost` (`/users/{userId}/saved_posts/{postId}`) are strictly private to `request.auth.uid == userId` (verified email). Creation requires the target published `CommunityPost` to exist and atomically increment `likesCount`/`savesCount` by `+1`. Deletion requires either that the parent post no longer exists (stale cleanup) or that `likesCount`/`savesCount` atomically decrements by `-1`.

## 2. The Adversarial Payloads (Must All Yield PERMISSION_DENIED)
1. **Unauthenticated Create**: Unauthenticated client attempts `setDoc('/private_vaults/pv-evil-1', ...)`.
2. **Unverified Email Create**: Authenticated client with `email_verified: false` attempts create.
3. **Identity Spoofing**: User A attempts create with `ownerUid: "userB"`.
4. **Ghost / Shadow Field Injection**: Owner attempts create/update adding `isAdmin: true` or `extraField: "hack"`.
5. **ID Poisoning**: Client attempts create with a 200-char document ID or invalid characters (`pv$bad`).
6. **Client Timestamp Tampering**: Client attempts create/update with custom `createdAt` or `updatedAt != request.time`.
7. **Immutable Owner Mutation**: Owner or creator attempts update changing `ownerUid` or `createdAt` or `id`.
8. **Cross-User Update**: Non-creator User B attempts update on User A's `private_vaults` document.
9. **Cross-User Delete**: Non-owner User B attempts delete on User A's `private_vaults` document.
10. **Blanket Unconstrained List**: Client attempts `getDocs(collection(db, 'private_vaults'))` without `where('isSearchable', '==', true)` or `where('ownerUid', '==', uid)`.
11. **Oversized Chunk / Denial-of-Wallet**: Owner attempts chunk write with `data.size() > 700000` or `searchTokens.size() > 24`.
12. **Orphan / Cross-Vault Chunk Write**: Non-creator User B attempts writing `/private_vaults/vaultA/chunks/0` where parent belongs to User A, or with mismatched `vaultId`.
13. **Creator Access Key Theft / Enumeration**: Non-owner, non-creator User B attempts `get` or `list` on `/private_vaults/vaultA/creator_access/key`.
14. **Non-Creator Token Management**: Any signed-in user other than verified `jonascapo283@gmail.com` attempts read/create/update/delete on `/theme_tokens` or write on `/claimable_codes`.
15. **Token Scraping / Enumeration**: Non-creator attempts `getDocs(collection(db, 'claimable_codes'))` (`allow list: if false`).
16. **Forged Theme Unlock**: User attempts writing `/users/{uid}/unlocked_themes/zelda-hyrule` referencing a nonexistent or deactivated (`active == false`) token code.
17. **Non-Creator Community Invite Write / Draft Read**: Non-creator attempts creating/updating/deleting `/community_invites/{id}` or reading unpublished invite cards.
18. **Malicious Invite Link / Oversized Icon**: Creator or client attempts writing `linkUrl: "javascript:alert(1)"` or `iconUrl.size() > 220000` in `/community_invites/{id}`.
19. **Unauthenticated Community Post Create**: Unauthenticated client attempts `setDoc('/community_posts/post_evil_1', ...)`.
20. **Unverified Email Community Post Create**: Authenticated user with `email_verified: false` attempts publishing or reacting on `/community_posts`.
21. **Community Post Identity Spoofing**: User A creates `/community_posts/post_spoof_1` with `creatorUid: "userB"`.
22. **Forged Initial Counters**: User A creates `/community_posts/post_fake_1` with `likesCount: 9999` or `savesCount: 500`.
23. **Shadow Field Injection on Community Post**: User A creates/updates `/community_posts/post_1` adding `featured: true` or `likedBy: ["userB"]`.
24. **Non-Atomic Counter Inflation**: User B updates `/community_posts/post_1` incrementing `likesCount` by `+1` or `+10` without atomically creating `/users/userB/liked_posts/post_1`.
25. **Standalone Reaction Without Counter Sync**: User B writes `/users/userB/saved_posts/post_1` without atomically incrementing `savesCount` on `/community_posts/post_1`.
26. **Cross-User Reaction Privacy Leak / Tampering**: User B attempts `get`, `list`, `create`, or `delete` on `/users/userA/liked_posts/{postId}` or `/users/userA/saved_posts/{postId}`.
27. **Cross-User Post Metadata Edit / Delete**: Non-creator User B attempts editing `title`/`description` or deleting User A's `/community_posts/post_1`.
28. **Community Post ID Poisoning & Malicious Avatar URL**: User attempts creating `/community_posts/bad$id` or setting `creatorPhoto: "javascript:alert(1)"` or `thumbnailUrl.size() > 180000`.
29. **Orphan / Cross-Owner / Oversized Post Chunk**: User B writes `/community_posts/postA/chunks/0`, writes a chunk for a nonexistent post, writes `data.size() > 650000`, or attempts `update` on a chunk.
30. **Blanket Unconstrained Community Post List**: Client attempts `getDocs(collection(db, 'community_posts'))` without `where('published', '==', true)` or `where('creatorUid', '==', uid)`.
