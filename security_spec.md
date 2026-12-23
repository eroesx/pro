# Security Specification — BilgeKaşif RBAC & Auth

## Data Invariants
1. **Owner & Admin PII Isolation**: `/users/{uid}` contains `email`. Only the document owner (`request.auth.uid == uid`) or a verified admin (`isAdmin()`) may read it. Non-admin users cannot list `/users`.
2. **No Self-Assigned Admin Role**: On profile `create`, non-admin users may only pick `role` in `['student', 'teacher', 'parent']` and `status == 'active'`.
3. **Immutable Role & Status for Non-Admins**: On profile `update`, a non-admin owner may only update `displayName`, `studentCharacter`, `teacherCharacter`, `className`, and `updatedAt`. Modifying `role`, `status`, `uid`, `email`, or `createdAt` is rejected.
4. **Verified Admin Email Only**: Bootstrapped admin check requires `request.auth.token.email == 'gokhan.eroglu@gmail.com' && request.auth.token.email_verified == true`.
5. **Protected Role Definitions**: `/roleDefinitions/{roleId}` is readable by signed-in users (no PII) and writable exclusively by `isAdmin()`. Deletion is denied for everyone. The `admin` role must always retain `canManageUsers == true` and `canEditRoles == true`.
6. **Trusted Admin Markers**: `/admins/{uid}` is writable only by `isAdmin()` and readable only by self or `isAdmin()`.
7. **Strict Timestamps & Schema**: All `createdAt` / `updatedAt` fields must equal `request.time`, all strings enforce `.size()` bounds, and all keys are constrained via `hasAll` / `hasOnly` / `affectedKeys().hasOnly`.

## Dirty Dozen Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Self-Admin Escalation on Signup**: `POST /users/{myUid}` with `{ role: 'admin', ... }` by non-admin.
2. **Role Tampering on Update**: `PATCH /users/{myUid}` changing `role` from `'student'` to `'admin'` or `'teacher'`.
3. **Account Reactivation Bypass**: Disabled user updating own `status` from `'disabled'` to `'active'`.
4. **Unverified Admin Email Spoof**: User with `email: 'gokhan.eroglu@gmail.com'` and `email_verified: false` attempting `list /users` or editing `/roleDefinitions/student`.
5. **Cross-User PII Read**: Student reading `/users/{otherStudentUid}`.
6. **Unauthorized User List Scrape**: Teacher or Parent calling `list /users`.
7. **Shadow Ghost Field Injection**: `PATCH /users/{myUid}` adding `{ isVerified: true, xpHack: 99999 }`.
8. **Fake Timestamp Injection**: Creating profile with `createdAt: '2020-01-01T00:00:00Z'`.
9. **Oversized DisplayName Poisoning**: Updating `displayName` to a 5,000-character string.
10. **Non-Admin Role Definition Edit**: Teacher attempting to update `/roleDefinitions/teacher` to grant `canManageUsers: true`.
11. **Admin Marker Self-Creation**: Student creating `/admins/{myUid}`.
12. **Role Deletion Attempt**: Even Admin attempting to delete `/roleDefinitions/student`.
