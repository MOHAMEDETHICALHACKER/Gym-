# VISHY FITNESS CENTRE — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Default-Deny Gate**: Unspecified paths and unauthenticated requests are rejected except for public catalog reads (`membershipPlans` active plans, `trainers` active roster, `settings/public`) and validated public `enquiries` submissions.
2. **No Self-Assigned Privilege**: Users creating `/users/{uid}` may ONLY assign `role: "MEMBER"` (unless email is the verified bootstrapped admin `shakeelmohamed082@gmail.com`). Users can NEVER update their own `role`, `memberId`, or `trainerId`.
3. **Email Verification Enforcement**: All privileged role checks (`isAdmin()`, `isReceptionist()`, `isTrainer()`) and authenticated mutations require `request.auth.token.email_verified == true`.
4. **PII Isolation**: `members`, `enquiries`, `payments`, `renewals`, `attendance`, and `auditLogs` restrict reads to `ADMIN`, `RECEPTIONIST`, assigned `TRAINER` (for members/workouts/diets), or the owning member (`resource.data.ownerUid == request.auth.uid`).
5. **Append-Only Audit Trail**: `/auditLogs/{logId}` rejects client `update` and `delete` operations even from authenticated users to preserve forensic integrity.
6. **Strict Schema & Bounds**: Every document enforces `hasAll` + `hasOnly`, string `.size()` limits, valid ID regex (`^[a-zA-Z0-9_\-]+$`), bounded arrays (`<= 25`), and `request.time` timestamp integrity on `createdAt`/`updatedAt`.

## 2. The Dirty Dozen Adversarial Payloads
1. **Role Escalation Create**: `{ uid: "u1", email: "user@test.com", displayName: "Mallory", role: "ADMIN" }` -> MUST FAIL `PERMISSION_DENIED`.
2. **Role Escalation Update**: Updating `/users/u1` with `{ role: "ADMIN" }` -> MUST FAIL `PERMISSION_DENIED`.
3. **Email Spoof Admin**: Token `{ email: "shakeelmohamed082@gmail.com", email_verified: false }` reading `/staff` -> MUST FAIL `PERMISSION_DENIED`.
4. **Shadow Field Injection**: Creating `/membershipPlans/p1` with extra field `isFreeOverride: true` -> MUST FAIL `PERMISSION_DENIED`.
5. **ID Poisoning**: Creating `/members/` with 300-char ID or `../../etc/passwd` -> MUST FAIL `PERMISSION_DENIED`.
6. **Blanket Enquiry Read**: Member (`role: "MEMBER"`) calling `list` on `/enquiries` -> MUST FAIL `PERMISSION_DENIED`.
7. **Cross-Member PII Read**: Member A reading `/members/memberB` where `ownerUid != uid` -> MUST FAIL `PERMISSION_DENIED`.
8. **Cross-Member Payment Read**: Member A listing `/payments` without `ownerUid == uid` -> MUST FAIL `PERMISSION_DENIED`.
9. **Audit Log Tampering**: Updating or deleting `/auditLogs/log1` -> MUST FAIL `PERMISSION_DENIED`.
10. **Negative Payment Injection**: Creating `/payments/pay1` with `amount: -5000` -> MUST FAIL `PERMISSION_DENIED`.
11. **Timestamp Forgery**: Creating `/attendance/a1` with `createdAt` set to a client-chosen past date -> MUST FAIL `PERMISSION_DENIED`.
12. **Oversized Payload (Denial of Wallet)**: Submitting `/enquiries/e1` with a 50,000-character `address` field -> MUST FAIL `PERMISSION_DENIED`.
