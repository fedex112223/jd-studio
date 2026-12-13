# Security Specification & Red-Team Verification for JD Studio

## 1. Data Invariants
1. A `PrivateVault` document at `/private_vaults/{vaultId}` cannot be created without a verified Firebase Auth user (`request.auth.token.email_verified == true`), matching `ownerUid == request.auth.uid`, strict key allowlisting, valid ID regex (`^[a-zA-Z0-9_-]+$`), valid bounds, and server timestamps (`request.time`).
2. `PrivateVault.id`, `PrivateVault.ownerUid`, and `PrivateVault.createdAt` are immutable after creation.
3. Unauthenticated users or non-owners can search/read only `isSearchable == true` directory entries and download encrypted `chunks` (which remain client-side AES-GCM-256 encrypted and unreadable without the creator's password).
4. Only the authenticated verified owner (`ownerUid == request.auth.uid`) can update or delete a `PrivateVault` or write/delete its `chunks` subcollection.
5. `PrivateVaultChunk` documents enforce parent existence (`exists(...)`), parent ownership (`get(...).data.ownerUid == request.auth.uid`), bounded `data` size (`<= 700000`), and `vaultId == parent {vaultId}`.
6. `ThemeToken` documents at `/theme_tokens/{tokenId}` and `ClaimableCode` documents at `/claimable_codes/{codeKey}` can ONLY be listed, created, updated, or deleted by the verified creator (`request.auth.token.email_verified == true && request.auth.token.email == 'jonascapo283@gmail.com'`).
7. Non-creator clients can never `list` `/claimable_codes` or read `/theme_tokens`; they may only `get` `/claimable_codes/{codeKey}` by exact secret token code (containing zero PII).
8. `UserUnlockedTheme` documents at `/users/{userId}/unlocked_themes/{themeId}` can only be read/written by `request.auth.uid == userId` with verified email, and writes strictly verify in Firestore Rules that `claimable_codes/{claimedCode}` exists, has `active == true`, and matches `themeId`.
9. `CommunityInvite` documents at `/community_invites/{inviteId}` can only be created, updated, or deleted by the verified creator (`request.auth.token.email_verified == true && request.auth.token.email == 'jonascapo283@gmail.com'`), enforcing strict key allowlists, `ownerUid == request.auth.uid`, valid `https?://` `linkUrl`, safe `iconUrl` (`https?://` or safe raster `data:image/`), bounded colors/scales/offsets, and server timestamps.
10. Non-creators can only read/list `CommunityInvite` documents where `published == true` (no draft leakage and zero PII stored).

## 2. The Adversarial Payloads (Must All Yield PERMISSION_DENIED)
1. **Unauthenticated Create**: Unauthenticated client attempts `setDoc('/private_vaults/pv-evil-1', ...)`.
2. **Unverified Email Create**: Authenticated client with `email_verified: false` attempts create.
3. **Identity Spoofing**: User A attempts create with `ownerUid: "userB"`.
4. **Ghost / Shadow Field Injection**: Owner attempts create/update adding `isAdmin: true` or `extraField: "hack"`.
5. **ID Poisoning**: Client attempts create with a 200-char document ID or invalid characters (`pv$bad`).
6. **Client Timestamp Tampering**: Client attempts create/update with custom `createdAt` or `updatedAt != request.time`.
7. **Immutable Owner Mutation**: Owner attempts update changing `ownerUid` or `createdAt` or `id`.
8. **Cross-User Update**: User B attempts update on User A's `private_vaults` document.
9. **Cross-User Delete**: User B attempts delete on User A's `private_vaults` document.
10. **Blanket Unconstrained List**: Client attempts `getDocs(collection(db, 'private_vaults'))` without `where('isSearchable', '==', true)` or `where('ownerUid', '==', uid)`.
11. **Oversized Chunk / Denial-of-Wallet**: Owner attempts chunk write with `data.size() > 700000` or `searchTokens.size() > 24`.
12. **Orphan / Cross-Vault Chunk Write**: User B attempts writing `/private_vaults/vaultA/chunks/0` where parent belongs to User A, or with mismatched `vaultId`.
13. **Non-Creator Token Management**: Any signed-in user other than verified `jonascapo283@gmail.com` attempts read/create/update/delete on `/theme_tokens` or write on `/claimable_codes`.
14. **Token Scraping / Enumeration**: Non-creator attempts `getDocs(collection(db, 'claimable_codes'))` (`allow list: if false`).
15. **Forged Theme Unlock**: User attempts writing `/users/{uid}/unlocked_themes/zelda-hyrule` referencing a nonexistent or deactivated (`active == false`) token code.
16. **Non-Creator Invite Mutation**: Any user other than verified `jonascapo283@gmail.com` attempts create, update, or delete on `/community_invites/{inviteId}`.
17. **Draft Invite Scraping**: Non-creator attempts reading or listing `/community_invites` documents with `published == false`.
18. **Unsafe Invite URL / Icon Poisoning**: Creator or client payload with `javascript:` `linkUrl`, SVG `data:image/svg+xml` `iconUrl`, or out-of-range `cardScale`.
