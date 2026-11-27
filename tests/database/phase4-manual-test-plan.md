# Phase 4 — Subscription database verification

Run this plan against a disposable Supabase project or isolated test data, never against real member records. Apply migrations in order and do not reset a database:

1. `20261127103000_phase2_auth_rbac.sql`
2. `20261127114000_phase3_members.sql`
3. `20261127123900_phase3_fix_get_members_role_ambiguity.sql`
4. `20261127124000_phase3_cast_auth_email_for_rpcs.sql`
5. `20261127130000_phase4_subscriptions.sql`

Create confirmed test accounts for an Owner, an Admin with all subscription permissions, an Admin without `subscriptions.view`, an Admin without `subscriptions.create`, and two Members. Confirm the Admin permission matrix contains the intended `subscriptions.*` grants. Use their UUIDs below in place of placeholders.

## Plan validation and history snapshots

- As an Admin with `subscriptions.create`, create a plan with a positive price and whole-day duration. Confirm zero/negative prices, more than two decimal places, invalid duration, and overlong names/descriptions are rejected.
- Create a subscription for Member A, then edit the plan name, price, and duration. Confirm the existing subscription still reports its original plan name, price, and duration snapshot, while a later subscription receives the new values.
- Deactivate the plan. Confirm it remains visible in the plan-management list but cannot be used to create or renew a subscription. Confirm no plan or subscription hard-delete endpoint is exposed.

## Member scope and permission enforcement

- Authenticate as Member A. Confirm direct `SELECT` from `public.subscriptions` is unavailable to the client and call `get_my_subscriptions()`. Confirm only Member A's rows are returned.
- Authenticate as Member B and repeat. Confirm Member A's rows are never returned by `get_my_subscriptions()`.
- With either Member, call `get_subscriptions`, `get_subscription_detail`, and `get_member_subscription_history` for another member. Confirm each call is denied.
- As an Admin without `subscriptions.view`, call the admin list/detail/history RPCs and `refresh_subscription_statuses()`. Confirm they are denied.
- As an Admin without `subscriptions.create`, call `create_subscription_plan`, `update_subscription_plan`, `set_subscription_plan_active`, `search_subscription_members`, and `create_subscription`. Confirm they are denied.
- As an Admin without `subscriptions.renew` or `subscriptions.cancel`, call the respective action RPCs. Confirm they are denied.
- As a Member, attempt direct `SELECT`, `INSERT`, `UPDATE`, and `DELETE` on both tables. Confirm subscription table reads and all writes are unavailable directly, plan reads are permission-gated, and the own-history RPC returns only that member's rows. The RLS policies remain defense-in-depth if table reads are ever granted later.

## Creation, overlap, renewal, cancellation, and expiry

- As an Admin with `subscriptions.create`, search members by partial name, phone, and email. Confirm inactive profiles do not appear and the RPC returns at most 20 results.
- Confirm staff accounts carrying the Owner or Admin role are not offered as subscription members, even when they also retain the Member role.
- Create a subscription with an active plan. Confirm `end_date = start_date + duration_days` and treat `end_date` as an exclusive boundary: the subscription is active while `current_date < end_date`.
- Attempt a second overlapping subscription without replacement confirmation. Confirm the RPC returns the expected conflict and inserts no row.
- Retry with `p_replace_existing = true`. Confirm the old period is ended at the new start boundary; if replacing a future period before it starts, confirm it is retained as cancelled history. Confirm the periods do not overlap.
- Renew an unexpired subscription. Confirm the new period starts at the old exclusive end boundary. Renew an expired subscription and confirm the new period starts today. Confirm cancelled subscriptions cannot be renewed, inactive plans cannot be selected, and any overlapping different period is rejected.
- Cancel an active subscription with a reason. Confirm status becomes `cancelled`, `cancelled_at` is set, the reason is retained, and history remains. Confirm a second cancellation and cancellation of an expired subscription are rejected.
- Create a test subscription whose computed end boundary is in the past. Confirm admin list/detail/member history and the member's own history report `expired` before refreshing. Run `refresh_subscription_statuses()` as an authorized Admin and confirm its stored status is updated to `expired`.
- Confirm an Admin without `subscriptions.view` cannot refresh statuses.

## Direct row checks as trusted SQL Editor operator

After the RPC checks, verify snapshot/history data from SQL Editor:

```sql
select
  member_id,
  plan_name_snapshot,
  plan_price_snapshot,
  duration_days_snapshot,
  start_date,
  end_date,
  status,
  cancelled_at,
  cancel_reason
from public.subscriptions
where member_id in ('MEMBER_A_UUID', 'MEMBER_B_UUID')
order by created_at desc;
```

Only use the SQL Editor for setup and inspection as a trusted operator. Do not use a `service_role` key in the browser or weaken RLS to make a test pass.
