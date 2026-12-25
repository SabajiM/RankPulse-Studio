# Security Specification — RankPulse Studio

## 1. Data Invariants
1. **Strict Ownership & Verified Identity**: Only authenticated users with `request.auth.token.email_verified == true` may read or write `campaigns` or `publishLogs`, and only for documents where `ownerId == request.auth.uid`.
2. **Referential Integrity**: A `publishLogs/{logId}` record cannot be created unless `/campaigns/{campaignId}` exists and belongs to `request.auth.uid`.
3. **Immutable Ownership & Timestamps**: `ownerId` and `createdAt` can never change after creation; `createdAt` and `updatedAt` must equal `request.time`.
4. **Terminal State Locking**: Once a campaign's `status` transitions to `archived`, no further updates are permitted.
5. **Immutable Audit Trail**: `publishLogs` documents cannot be updated after creation.
6. **Strict Schema & Size Bounds**: Unknown ("shadow") fields are rejected via `hasOnly()`; every string and array enforces explicit size limits; all document IDs and `urlSlug` enforce regex patterns.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Read/Write**: Attempt to create or read `/campaigns/camp_1` with `auth == null`.
2. **Unverified Email Bypass**: Authenticated user with `email_verified: false` attempts to create a campaign.
3. **Owner Spoofing on Create**: User `alice` creates `/campaigns/camp_2` with `ownerId: "bob"`.
4. **Cross-Tenant Read/List Scrape**: User `alice` lists `/campaigns` without scoping to `ownerId == "alice"`, or reads `/campaigns/bob_camp`.
5. **Shadow Field Injection**: User `alice` creates or updates a campaign including extra field `isAdmin: true` or `credits: 9999`.
6. **ID Poisoning**: User `alice` attempts to write to `/campaigns/../../evil!id` or a 200-character document ID.
7. **Timestamp Forgery**: User `alice` creates a campaign with a client-forged `createdAt` timestamp instead of `serverTimestamp()`.
8. **Immutable Field Mutation**: User `alice` updates an existing campaign attempting to change `ownerId` or `createdAt`.
9. **Terminal State Violation**: User `alice` attempts to update a campaign whose existing `status` is `archived`.
10. **Orphaned / Hijacked Publish Log**: User `alice` creates `/publishLogs/log_1` referencing a non-existent `campaignId` or a `campaignId` owned by `bob`.
11. **Audit Log Tampering**: User `alice` attempts to `update` an existing `/publishLogs/log_1` to change `status` from `failed` to `published`.
12. **Array / Payload Exhaustion**: User `alice` creates a campaign with `secondaryKeywords` containing 50 items or a 20,000-char `seoTitle`.
