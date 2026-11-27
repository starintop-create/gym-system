# Phase 3 Members Management — Manual Database Test Plan

Run these checks in a disposable Supabase project or with dedicated test accounts. Do not use real member accounts for privilege or status-change tests. Never use a `service_role` key in the browser or test client.

## 1. Apply the migration

1. Confirm the Phase 2 migration is already applied.
2. From the project root, run `npx supabase migration list --linked`.
3. If the project is linked and the Phase 3 migration is pending, run `npx supabase db push`.
4. If the CLI is unavailable, open Supabase Dashboard → SQL Editor and run the complete `supabase/migrations/20261127114000_phase3_members.sql` file, then `supabase/migrations/20261127123900_phase3_fix_get_members_role_ambiguity.sql`, then `supabase/migrations/20261127124000_phase3_cast_auth_email_for_rpcs.sql`.
5. Verify `profiles.account_status` exists, existing profiles have `active`, and the account-status check constraint and status/created-date index are present.
6. If SQL Editor was used, reconcile the manually applied migrations with CLI migration history before a future `supabase db push`.

## 2. Registration trigger and default status

1. With email confirmation enabled, register a new test account through `/register` with a name and phone.
2. Confirm the email and sign in.
3. As a database operator, verify the Auth user has exactly the Member role, a matching `profiles` row, and `account_status = 'active'`.
4. Confirm the profile and Member role were created by the existing Phase 2 Auth trigger; Phase 3 must not create a separate members table.

## 3. Authorization and server-side listing

1. Sign in as a Member and call `get_members` and `get_member_detail` using that member's authenticated JWT. Both calls must fail with permission denied.
2. Sign in as an Admin without `members.view`; verify both RPCs are denied.
3. Grant `members.view` to a test Admin through the existing Owner workflow.
4. Verify that Admin can list members, search by partial name/phone/email, filter independently by status and role, and paginate 20 records at a time.
5. Verify the total count remains the full filtered count on each page, including a search with no results and an offset beyond the final page.
6. Send invalid page limits (0 and 101), negative offsets, and unsupported status/role strings directly to `get_members`; each must fail with invalid input.

## 4. Details, updates, and status protection

1. With `members.view`, load a member detail and verify email is read-only and roles are displayed.
2. With `members.update`, update a non-Owner's name and phone; verify `updated_at` advances.
3. Attempt to update an Owner profile as Admin; it must be denied. Verify an Owner with `members.update` can edit a profile.
4. Attempt to change the current caller's status; it must be denied.
5. Attempt to change an Owner's status; it must be denied, including when called by Owner.
6. Change a non-Owner test account between active, suspended, and deactivated; verify the profile value updates.
7. Using an authenticated client, attempt a direct table update of `profiles.account_status`; it must be denied. Do not use the SQL Editor for this test, since its operator role bypasses client grants.
8. Confirm each status still permits the account to authenticate; status is metadata only and does not block Supabase Auth login.

## 5. Add-member confirmation behavior

Run only in a disposable project or staging Auth configuration:

1. **Confirmation enabled:** sign in as Admin, create a member from `/admin/members/new`, and verify a confirmation notice appears. The Auth session must remain the Admin session; after email confirmation, the new user must have an active profile and Member role.
2. **Confirmation disabled:** temporarily disable email confirmation only in the disposable/staging project. Sign in as Admin and create a member. Verify the app immediately signs out the returned new-user session, routes to login, and explains that the Admin must sign in again. Then verify the new user has the Member role and active profile.
3. Restore the original confirmation setting after the test.
4. Attempt to create a duplicate email; verify the existing duplicate-email message is shown, with no raw database/Auth error displayed.
5. Confirm there is no hard-delete UI/RPC in Phase 3. Do not delete test Auth users through production data paths.
