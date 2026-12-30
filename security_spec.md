# ChukwuAlaoma Gallery (CA Gallery) — Security Specification

## 1. Data Invariants

1. **Identity & Verification**: Every read and write on user data, collections, and media items requires an authenticated user with `email_verified == true`.
2. **PII Isolation**: A user document (`/users/{userId}`) containing `email` may only be read by its owner (`uid == userId`) or by verified collaborators explicitly listed in `gallerySharedWithEmails`.
3. **Collection Ownership Integrity**: `ownerId`, `ownerEmail`, and `createdAt` on `/collections/{collectionId}` are immutable after creation.
4. **Parent-Child Relational Integrity**: Every `/mediaItems/{mediaItemId}` must reference an existing parent `/collections/{collectionId}` and inherit the parent's `ownerId`. Only an owner or authorized Editor may create or delete media items inside a collection.
5. **Bounded Sharing Allowlists**: All sharing arrays (`gallerySharedWithEmails`, `galleryEditorEmails`, `sharedWithEmails`, `sharedEditorEmails`) are capped at `<= 25` entries to prevent unbounded list attacks and maintain fast queries.
6. **Isolated Metric Increments**: Authorized Viewers may increment `viewCount` or `downloadCount` by strictly `+1` without gaining write access to any structural metadata field.
7. **Strict Temporal Integrity**: `createdAt` must equal `request.time` on creation and never change; `updatedAt` must equal `request.time` on create and metadata updates.
8. **Zero Shadow Fields**: Document creation enforces `keys().hasAll(...)` and `keys().hasOnly(...)`; updates use action-based `affectedKeys().hasOnly(...)`.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Unverified Email Spoofing (GET `/users/{ownerId}`)**: Auth token has `email: "friend@example.com"`, `email_verified: false` while listed in `gallerySharedWithEmails` → **DENY**.
2. **Identity Spoofing on User Create (CREATE `/users/{otherUid}`)**: Auth UID is `userA`, payload sets `uid: "userB"` → **DENY**.
3. **Shadow Field Injection (CREATE `/collections/{id}`)**: Valid collection payload plus `"isAdmin": true` → **DENY**.
4. **Orphaned Media Write (CREATE `/mediaItems/{id}`)**: `collectionId: "nonexistent-col"` → **DENY**.
5. **Cross-Tenant Owner Mismatch (CREATE `/mediaItems/{id}`)**: Parent collection belongs to `ownerA`, payload sets `ownerId: "attackerB"` → **DENY**.
6. **Viewer Escalation Update (UPDATE `/collections/{id}`)**: Viewer attempts to modify `title` or `sharedEditorEmails` → **DENY**.
7. **Viewer Structural Media Tamper (UPDATE `/mediaItems/{id}`)**: Viewer attempts to update `storageUrl` alongside `viewCount + 1` → **DENY**.
8. **Counter Manipulation (UPDATE `/mediaItems/{id}`)**: Viewer attempts to set `viewCount: existing + 500` or `viewCount: 0` → **DENY**.
9. **ID Poisoning (CREATE `/collections/{1.5KB junk id}`)**: Path ID exceeds 128 chars or contains disallowed characters → **DENY**.
10. **Non-HTTPS URL Injection (CREATE `/mediaItems/{id}`)**: `storageUrl: "javascript:alert(1)"` or `"http://insecure.example/a.jpg"` → **DENY**.
11. **Timestamp Forgery (CREATE `/collections/{id}`)**: `createdAt` set to a past client date instead of `request.time` → **DENY**.
12. **Blanket List Scraping (LIST `/users` or `/collections`)**: Unscoped query attempting to list all documents not owned by or shared with the caller → **DENY**.
