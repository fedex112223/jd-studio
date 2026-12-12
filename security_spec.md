# Security Specification & Red-Team Verification for JD Studio Remote Vaults

## 1. Data Invariants
1. A `PrivateVault` document at `/private_vaults/{vaultId}` cannot be created without a verified Firebase Auth user (`request.auth.token.email_verified == true`), matching `ownerUid == request.auth.uid`, strict key allowlisting, valid ID regex (`^[a-zA-Z0-9_-]+$`), valid bounds, and server timestamps (`request.time`).
2. `PrivateVault.id` and `PrivateVault.ownerUid` and `PrivateVault.createdAt` are immutable after creation.
3. Unauthenticated users or non-owners can search/read only `isSearchable == true` directory entries and download encrypted `chunks` (which remain client-side AES-GCM-256 encrypted and unreadable without the creator's password).
4. Only the authenticated verified owner (`ownerUid == request.auth.uid`) can update or delete a `PrivateVault` or write/delete its `chunks` subcollection.
5. `PrivateVaultChunk` documents enforce parent existence (`exists(...)`), parent ownership (`get(...).data.ownerUid == request.auth.uid`), bounded `data` size (`<= 700000`), and `vaultId == parent {vaultId}`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Yield PERMISSION_DENIED)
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
