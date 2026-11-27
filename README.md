# Gym Management System

Phase 2 adds Supabase authentication, self-service profiles, protected routing, and database-enforced role permissions to the Phase 1 React + TypeScript application. The existing Arabic/English, RTL/LTR, theme, and PWA foundation is retained.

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

The Supabase CLI configuration is in `supabase/config.toml`; the Phase 2 schema and policies are in `supabase/migrations/20261127103000_phase2_auth_rbac.sql`.

Install the Supabase CLI using its official instructions, then from the project root:

```sh
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

Review the migration before applying it to a production project. It creates `profiles`, `roles`, `permissions`, `user_roles`, and `role_permissions`, seeds the initial roles/permissions, installs the auth-user profile/member-role trigger, and enables RLS. The migration has not been applied to a live project as none is configured in this workspace.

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

The application has no subscription/payment/member-management data tables in this phase. Their permission keys are seeded for future phases; those keys do not create the corresponding business features.

## Testing and verification

Commands:

- `npm run typecheck`
- `npm test`
- `npm run lint`
- `npm run build`

Unit tests cover form schemas, rejection of role fields in signup/profile input, authorization decisions, session restoration/subscription cleanup, and local logout scope. Database behavior requires a configured Supabase project; see [tests/database/phase2-manual-test-plan.md](./tests/database/phase2-manual-test-plan.md) for a repeatable RLS, trigger, and bootstrap test plan.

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
