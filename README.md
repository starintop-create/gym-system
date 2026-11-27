# Gym Management System

Phase 3 adds member search, details, editing, account-status management, and member creation to the Phase 1 React + TypeScript foundation and Phase 2 Supabase authentication/RBAC. The Arabic/English, RTL/LTR, theme, and PWA foundation is retained.

## Local setup

Requirements: Node.js 20.19+ or 22.12+, npm, and a Supabase project.

1. Copy `.env.example` to `.env.local`.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from the Supabase project’s API settings. Existing `VITE_SUPABASE_ANON_KEY` configurations are also supported. The browser uses only the anon/publishable key.
3. Install packages and run the app:

   ```sh
   npm install
   npm run dev
   ```

Never put a `service_role` or secret key in a `VITE_*` variable, source file, or browser request.

## Supabase configuration and migrations

The Supabase CLI configuration is in `supabase/config.toml`. Database changes are versioned in:

- Phase 2 auth/RBAC: `supabase/migrations/20261127103000_phase2_auth_rbac.sql`
- Phase 3 member management: `supabase/migrations/20261127114000_phase3_members.sql`
- Phase 3 RPC ambiguity fix: `supabase/migrations/20261127123900_phase3_fix_get_members_role_ambiguity.sql`
- Phase 3 RPC return-type fix: `supabase/migrations/20261127124000_phase3_cast_auth_email_for_rpcs.sql`
- Phase 4 subscriptions: `supabase/migrations/20261127130000_phase4_subscriptions.sql`

Install the Supabase CLI using its official instructions, then from the project root:

```sh
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

Review each migration before applying it to a production project. Apply Phase 2 before Phase 3, then Phase 4; `supabase db push` applies pending migrations in order, including the follow-up Phase 3 RPC fixes. Phase 2 creates profiles and RBAC tables, seeds roles/permissions, installs the profile/member-role trigger, and enables RLS. Phase 3 adds account status and permission-checked member RPCs. Follow-up migrations fix a PL/pgSQL variable/column ambiguity and explicitly cast Auth email values to the RPC return type. Phase 4 adds subscription plans and subscription RPCs without changing earlier migrations. The Phase 3 migrations do not create a second members table.

If applying through Supabase Dashboard → SQL Editor, run the full Phase 2 migration first when it has not already been applied, then run the full Phase 3 migration and both Phase 3 RPC fixes in order, followed by the Phase 4 migration. A manual SQL Editor run does not necessarily register the version in the Supabase CLI migration history; reconcile migration history before a later CLI `db push`.

## Authentication flows

- Public routes: `/login`, `/register`, `/forgot-password`, and `/reset-password`.
- New registrations accept full name, phone, email, and password. The database trigger always creates the Member assignment; registration metadata is never used to assign roles.
- If email confirmation is enabled, registration shows a confirmation notice and does not assume the user has a session.
- Login uses Supabase’s persisted session behavior. Logout clears the local Supabase session and app query cache.
- Recovery requests use a generic success response, so the UI does not reveal whether an email is registered. A valid Supabase recovery session is required to submit a new password.
- Protected routes wait for session restoration. `/member` requires authentication; `/admin` requires `members.view`; `/admin/roles` requires Owner. These are UI protections only—database RLS and owner-checked RPCs are the security boundary.

In the Supabase Dashboard, set the Site URL to the deployed app origin and add `/login` and `/reset-password` to the allowed redirect URLs. Configure the Auth email provider and SMTP according to the gym’s delivery requirements. Local defaults are in `supabase/config.toml`; hosted Auth settings must also be set in the Dashboard. Email confirmation is enabled in the local config by default.

## First Owner initialization

Owner is not granted during signup and cannot be selected in the UI. Bootstrap it only after the migration is applied:

1. Register the gym owner through `/register` and confirm that email if confirmation is enabled.
2. In Supabase Dashboard → Authentication → Users, copy that confirmed user’s UUID.
3. Open the Dashboard SQL Editor as the trusted `postgres` operator and run:

   ```sql
   select public.bootstrap_first_owner('CONFIRMED_AUTH_USER_UUID');
   ```

The operation is one-time: repeating it for the same UUID is a no-op; attempting to bootstrap a different user after an Owner exists is rejected. The function checks `session_user = 'postgres'`, requires a confirmed Auth user, and is not executable by `anon`, `authenticated`, or `service_role`. There is no public Owner-grant endpoint. Do not call it from the browser or a client-side script.

After the Owner signs in, use **Role management** at `/admin/roles` to assign or remove Admin access and select Admin permissions. The Owner role and its permissions are not editable through the app.

## Roles, permissions, and RLS

The stable role keys are `owner`, `admin`, and `member`. The migration seeds all requested permission keys. Admin initially receives permissions marked `admin_assignable`; Owner can narrow that set in the permission matrix. Member receives only `announcements.view` and `notifications.view` by default.

RLS restricts profile reads/updates to the user or Owner; column grants allow profile updates only to `full_name`, `phone`, and `avatar_url`. Role assignments and permission mappings are read-only through table APIs. Owner management uses security-definer RPCs with an empty `search_path`, explicit caller checks, and input allowlists. Owner assignments are excluded from the management UI and protected by database triggers; direct clients cannot insert or delete role assignments. The last Owner cannot be removed.

There is no separate members table; member records remain in `profiles`. Payment tables and payment processing are not part of the subscription phase. The relevant permission keys are seeded for the later payments phase.

## Phase 3 — Members management

- `/admin` is the working dashboard and member-management workspace. Search, filters, pagination, create-member form, and selected member details/edit/status actions are available from this page without navigating away. `/admin/members` remains an alias to the same workspace.
- The list server-side searches/filters/paginates member profiles, including names, phone numbers, emails, roles, statuses, and join dates.
- `/admin/members/new` requires `members.create`; `/admin/members/:id` requires the existing parent `members.view` permission. Editing/status changes require `members.update`.
- The database remains the authorization boundary: member list/detail/update/status operations use RPCs that independently check permissions. Email and roles are read-only on the detail page; account creation always uses the existing Auth-user trigger to assign Member.
- Account statuses (`active`, `suspended`, `deactivated`) are administrative metadata only. They do **not** prevent Supabase Auth login.
- Member creation depends on Supabase Auth email confirmation. If confirmation is disabled, Supabase returns a session for the new account; the app immediately signs it out locally, and the administrator must sign in again.
- There is no hard-delete action, and the seeded `members.delete` permission remains unused. Deactivation is the supported removal action in this phase; permanent Auth/profile deletion requires a secure server-side process in a later phase.
- Apply `20261127114000_phase3_members.sql` after Phase 2. See [tests/database/phase3-manual-test-plan.md](./tests/database/phase3-manual-test-plan.md) for role, RPC, RLS, and email-confirmation checks.

## Phase 4 — Subscriptions

- Adds subscription plan management at `/admin/plans`, including create/edit and deactivate/reactivate actions. Plans are never hard-deleted.
- Adds the admin subscription list at `/admin/subscriptions`, creation at `/admin/subscriptions/new`, detail and renewal/cancellation actions at `/admin/subscriptions/:id`, and per-member history at `/admin/subscriptions/member/:memberId`.
- Members can view only their own history at `/member/subscriptions`. All admin actions are guarded by the corresponding `subscriptions.view`, `subscriptions.create`, `subscriptions.renew`, or `subscriptions.cancel` permission in both routes/UI and database RPCs.
- Each subscription captures the plan name, price, and duration at creation, so editing a plan affects future subscriptions only.
- Subscription dates use an exclusive end boundary: `end_date = start_date + duration_days`, and the subscription is active only while the current date is before that boundary. Renewing an unexpired subscription begins at its previous end boundary; renewing an expired subscription begins today.
- Creating an overlapping subscription requires a confirmation. Confirming ends an already-started period at the new start boundary, or records a not-yet-started overlapping period as cancelled; the database serializes changes per member and rejects unconfirmed overlaps.
- The database derives `expired` status in list/detail/history RPCs and includes a permission-checked `refresh_subscription_statuses()` RPC to persist expired statuses. No payment processing, refunds, or hard deletion is included.
- Apply `20261127130000_phase4_subscriptions.sql` after Phases 2 and 3. The migration enables RLS, serves subscription reads through permission-checked RPCs (with own-row/admin RLS as defense in depth), permission-gates plan reads, revokes direct client writes, and routes all changes through `SECURITY DEFINER` RPCs. Run [tests/database/phase4-manual-test-plan.md](./tests/database/phase4-manual-test-plan.md) against a disposable project before production approval.

## Testing and verification

Commands:

- `npm run typecheck`
- `npm test`
- `npm run lint`
- `npm run build`

Unit tests cover auth/member/subscription form schemas, rejection of role fields in signup/profile input, member-filter normalization, subscription end/status/renewal date rules, authorization decisions, session restoration/subscription cleanup, and local logout scope. Database behavior requires a configured Supabase project; see the Phase 2, Phase 3, and [Phase 4](./tests/database/phase4-manual-test-plan.md) manual plans for repeatable RLS, trigger, RPC, and workflow tests.

## Troubleshooting

- **Authentication is not configured:** check `.env.local` names and restart Vite after changing them.
- **Role settings fail to load:** verify the migration was applied and the current user has the Owner assignment.
- **Signup succeeds but login is blocked:** confirm the email link and ensure `/login` is an allowed redirect URL.
- **Recovery link is expired:** request a new link; the reset form only accepts an active recovery session.
- **Admin cannot open a section:** the Owner must grant the required permission. Database policies still enforce access independently.
- **Profile is missing:** verify the auth-user trigger was installed and inspect Supabase database logs; do not create a profile with privileged frontend credentials.

## Project commands

- `npm run dev` — start Vite
- `npm run typecheck` — TypeScript project checks
- `npm test` — run unit tests
- `npm run test:watch` — watch unit tests
- `npm run lint` — Oxlint
- `npm run build` — type-check and create production assets
- `npm run preview` — preview the production build
