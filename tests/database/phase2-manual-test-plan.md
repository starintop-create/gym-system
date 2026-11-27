# Phase 2 database verification plan

Run this plan against a disposable Supabase project after applying the Phase 2 migration. Do not use a production account or real member data for negative tests.

## Registration trigger

1. Register a test user through `/register` and confirm the email if required.
2. In SQL Editor, check that `profiles.id` matches `auth.users.id`, the profile has the submitted name/phone, and `user_roles` contains only the `member` role.
3. Repeat with a direct signup request whose user metadata contains `"role": "owner"`; verify the database still assigns only `member`.
4. Verify the profile trigger runs for Auth users created through the Supabase Dashboard as well.

## Owner bootstrap and protection

1. Run `select public.bootstrap_first_owner('<confirmed-owner-uuid>');` as `postgres`.
2. Repeat the same statement and verify it succeeds without adding a duplicate assignment.
3. Run it with another confirmed UUID and verify it is rejected.
4. Sign in as Owner and verify `public.is_owner()` returns `true` and `public.get_my_permissions()` returns the seeded permission set.
5. In a transaction, attempt to delete the only Owner assignment as `postgres`; verify the trigger rejects it, then roll back.
6. Attempt to change/delete the Owner role or its `role_permissions`; verify the protected-role triggers reject the operation.

## RLS and privilege escalation

Use the Supabase client as separate Member and Admin test accounts, or simulate a JWT in SQL Editor. Example SQL Editor context:

```sql
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '<MEMBER_UUID>', true);
```

As a Member, verify:

- Selecting another user’s profile returns no row.
- Updating the current user’s `full_name`/`phone` succeeds, while updating `id`, `created_at`, or `updated_at` is denied.
- Direct `insert`, `update`, or `delete` against `user_roles`, `role_permissions`, and `permissions` is denied.
- Calling `set_admin_assignment` or `set_admin_permissions` fails with an authorization error.
- `/admin` redirects to `/member`, and `/member` remains available.

As an Admin, verify:

- `/admin` is allowed only when `members.view` is granted.
- Removing a permission in the Owner matrix blocks the matching UI route after permission data refresh.
- Direct table writes and Owner-only RPC calls remain denied, even if a request is manually crafted.

As Owner, verify:

- The role management page lists eligible non-Owner accounts and updates Admin assignments after confirmation.
- The permission matrix omits Owner-only permissions and saves only `admin_assignable` keys.
- The Owner account cannot be assigned/removed from the Admin list.
- A forged `set_admin_permissions` request containing `roles.manage` or `permissions.manage` is rejected.

Finish any simulated SQL context with `rollback;`. Review Postgres/Auth logs for trigger or RLS errors. Do not expose service-role credentials during these tests.
