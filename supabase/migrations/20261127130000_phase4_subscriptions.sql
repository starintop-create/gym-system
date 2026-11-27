begin;

create table public.subscription_plans (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  price numeric(10, 2) not null,
  duration_days integer not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid not null references auth.users(id) on delete restrict,
  constraint subscription_plans_name_length check (char_length(btrim(name)) between 2 and 120),
  constraint subscription_plans_description_length check (description is null or char_length(description) <= 1000),
  constraint subscription_plans_price_positive check (price > 0),
  constraint subscription_plans_duration_positive check (duration_days > 0)
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.profiles(id) on delete restrict,
  plan_id uuid not null references public.subscription_plans(id) on delete restrict,
  start_date date not null,
  end_date date not null,
  status text not null default 'active',
  cancelled_at timestamptz,
  cancel_reason text,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  plan_name_snapshot text not null,
  plan_price_snapshot numeric(10, 2) not null,
  duration_days_snapshot integer not null,
  constraint subscriptions_date_range check (end_date > start_date),
  constraint subscriptions_status_check check (status in ('active', 'expired', 'cancelled')),
  constraint subscriptions_cancelled_fields_check check (
    (status = 'cancelled' and cancelled_at is not null)
    or (status <> 'cancelled' and cancelled_at is null)
  ),
  constraint subscriptions_snapshot_price_positive check (plan_price_snapshot > 0),
  constraint subscriptions_snapshot_duration_positive check (duration_days_snapshot > 0),
  constraint subscriptions_cancel_reason_length check (cancel_reason is null or char_length(cancel_reason) <= 500)
);

comment on column public.subscriptions.plan_name_snapshot is
  'Immutable-at-purchase plan name; later plan edits must not rewrite subscription history.';
comment on column public.subscriptions.plan_price_snapshot is
  'Price captured when the subscription was created, independent of later plan edits.';
comment on column public.subscriptions.duration_days_snapshot is
  'Duration captured when the subscription was created, independent of later plan edits.';
comment on column public.subscriptions.end_date is
  'Exclusive end boundary: the subscription is active while current_date is before end_date.';

create index subscriptions_member_id_idx on public.subscriptions (member_id);
create index subscriptions_status_idx on public.subscriptions (status);
create index subscriptions_end_date_idx on public.subscriptions (end_date);
create index subscriptions_plan_id_idx on public.subscriptions (plan_id);
create index subscription_plans_active_name_idx on public.subscription_plans (is_active, name);

alter table public.subscription_plans enable row level security;
alter table public.subscriptions enable row level security;

revoke all on table public.subscription_plans from public, anon, authenticated;
revoke all on table public.subscriptions from public, anon, authenticated;
grant select on table public.subscription_plans to authenticated;

create policy subscription_plans_read_by_permission
  on public.subscription_plans
  for select
  to authenticated
  using (public.has_permission('subscriptions.view'));

create policy subscriptions_read_own_or_by_permission
  on public.subscriptions
  for select
  to authenticated
  using (
    member_id = (select auth.uid())
    or public.has_permission('subscriptions.view')
  );

create function public.get_subscription_plans(p_include_inactive boolean default false)
returns table (
  id uuid,
  name text,
  description text,
  price numeric,
  duration_days integer,
  is_active boolean,
  created_at timestamptz,
  updated_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null
     or not (
       public.has_permission('subscriptions.view')
       or public.has_permission('subscriptions.create')
       or public.has_permission('subscriptions.renew')
     ) then
    raise exception using errcode = '42501', message = 'Subscription plan access denied';
  end if;

  return query
  select plan.id, plan.name, plan.description, plan.price, plan.duration_days,
         plan.is_active, plan.created_at, plan.updated_at
  from public.subscription_plans as plan
  where p_include_inactive or plan.is_active
  order by plan.is_active desc, plan.name;
end;
$$;

create function public.search_subscription_members(p_search text)
returns table (
  member_id uuid,
  full_name text,
  phone text,
  email text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_search text := pg_catalog.btrim(p_search);
begin
  if (select auth.uid()) is null or not public.has_permission('subscriptions.create') then
    raise exception using errcode = '42501', message = 'Subscription create permission required';
  end if;

  if v_search is null or pg_catalog.char_length(v_search) < 2 or pg_catalog.char_length(v_search) > 120 then
    raise exception using errcode = '22023', message = 'Invalid member search';
  end if;

  return query
  select profile.id, profile.full_name, profile.phone, auth_user.email::text
  from public.profiles as profile
  join auth.users as auth_user on auth_user.id = profile.id
  where profile.account_status = 'active'
    and exists (
      select 1
      from public.user_roles as user_role
      join public.roles as assigned_role on assigned_role.id = user_role.role_id
      where user_role.user_id = profile.id
        and assigned_role.role_key = 'member'
    )
    and not exists (
      select 1
      from public.user_roles as staff_role
      join public.roles as privileged_role on privileged_role.id = staff_role.role_id
      where staff_role.user_id = profile.id
        and privileged_role.role_key in ('owner', 'admin')
    )
    and (
      profile.full_name ilike '%' || v_search || '%'
      or profile.phone ilike '%' || v_search || '%'
      or auth_user.email ilike '%' || v_search || '%'
    )
  order by profile.full_name, profile.id
  limit 20;
end;
$$;

create function public.get_subscriptions(
  p_search text default null,
  p_plan_id uuid default null,
  p_status text default null,
  p_limit integer default 20,
  p_offset integer default 0
)
returns table (
  id uuid,
  member_id uuid,
  member_name text,
  member_email text,
  plan_id uuid,
  plan_name text,
  plan_price numeric,
  start_date date,
  end_date date,
  status text,
  created_by_name text,
  created_at timestamptz,
  total_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_search text := nullif(pg_catalog.btrim(p_search), '');
  v_status text := p_status;
  v_limit integer := p_limit;
  v_offset integer := p_offset;
begin
  if (select auth.uid()) is null or not public.has_permission('subscriptions.view') then
    raise exception using errcode = '42501', message = 'Subscription view permission required';
  end if;

  if v_limit is null or v_limit < 1 or v_limit > 100 or v_offset is null or v_offset < 0 then
    raise exception using errcode = '22023', message = 'Invalid subscription pagination';
  end if;
  if v_search is not null and pg_catalog.char_length(v_search) > 120 then
    raise exception using errcode = '22023', message = 'Invalid subscription search';
  end if;
  if v_status is not null and v_status not in ('active', 'expired', 'cancelled') then
    raise exception using errcode = '22023', message = 'Invalid subscription status';
  end if;

  return query
  with filtered as materialized (
    select
      subscription.id as subscription_id,
      subscription.member_id as subscription_member_id,
      member.full_name as subscription_member_name,
      auth_user.email::text as subscription_member_email,
      subscription.plan_id as subscription_plan_id,
      subscription.plan_name_snapshot as subscription_plan_name,
      subscription.plan_price_snapshot as subscription_plan_price,
      subscription.start_date as subscription_start_date,
      subscription.end_date as subscription_end_date,
      case
        when subscription.status = 'cancelled' then 'cancelled'
        when subscription.status = 'expired' or subscription.end_date <= current_date then 'expired'
        else 'active'
      end as effective_status,
      creator.full_name as subscription_created_by_name,
      subscription.created_at as subscription_created_at
    from public.subscriptions as subscription
    join public.profiles as member on member.id = subscription.member_id
    join auth.users as auth_user on auth_user.id = subscription.member_id
    left join public.profiles as creator on creator.id = subscription.created_by
    where (p_plan_id is null or subscription.plan_id = p_plan_id)
      and (
        v_search is null
        or member.full_name ilike '%' || v_search || '%'
        or member.phone ilike '%' || v_search || '%'
        or auth_user.email ilike '%' || v_search || '%'
        or subscription.plan_name_snapshot ilike '%' || v_search || '%'
      )
  ),
  selected as materialized (
    select *
    from filtered
    where v_status is null or filtered.effective_status = v_status
  ),
  page as materialized (
    select *
    from selected
    order by selected.subscription_created_at desc, selected.subscription_id
    limit v_limit
    offset v_offset
  ),
  total as (
    select pg_catalog.count(*) as total_count from selected
  ),
  rows_with_empty_page as (
    select
      page.subscription_id,
      page.subscription_member_id,
      page.subscription_member_name,
      page.subscription_member_email,
      page.subscription_plan_id,
      page.subscription_plan_name,
      page.subscription_plan_price,
      page.subscription_start_date,
      page.subscription_end_date,
      page.effective_status,
      page.subscription_created_by_name,
      page.subscription_created_at,
      total.total_count,
      false as is_empty_page
    from page
    cross join total
    union all
    select
      null::uuid, null::uuid, null::text, null::text, null::uuid, null::text,
      null::numeric, null::date, null::date, null::text, null::text, null::timestamptz,
      total.total_count, true
    from total
    where not exists (select 1 from page)
  )
  select
    rows_with_empty_page.subscription_id,
    rows_with_empty_page.subscription_member_id,
    rows_with_empty_page.subscription_member_name,
    rows_with_empty_page.subscription_member_email,
    rows_with_empty_page.subscription_plan_id,
    rows_with_empty_page.subscription_plan_name,
    rows_with_empty_page.subscription_plan_price,
    rows_with_empty_page.subscription_start_date,
    rows_with_empty_page.subscription_end_date,
    rows_with_empty_page.effective_status,
    rows_with_empty_page.subscription_created_by_name,
    rows_with_empty_page.subscription_created_at,
    rows_with_empty_page.total_count
  from rows_with_empty_page
  order by rows_with_empty_page.is_empty_page, rows_with_empty_page.subscription_created_at desc;
end;
$$;

create function public.get_subscription_detail(p_subscription_id uuid)
returns table (
  id uuid,
  member_id uuid,
  member_name text,
  member_phone text,
  member_email text,
  plan_id uuid,
  plan_name text,
  plan_price numeric,
  duration_days integer,
  start_date date,
  end_date date,
  status text,
  cancelled_at timestamptz,
  cancel_reason text,
  created_by uuid,
  created_by_name text,
  created_at timestamptz,
  updated_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or not public.has_permission('subscriptions.view') then
    raise exception using errcode = '42501', message = 'Subscription view permission required';
  end if;
  if p_subscription_id is null then
    raise exception using errcode = '22023', message = 'Invalid subscription id';
  end if;

  return query
  select
    subscription.id,
    subscription.member_id,
    member.full_name,
    member.phone,
    auth_user.email::text,
    subscription.plan_id,
    subscription.plan_name_snapshot,
    subscription.plan_price_snapshot,
    subscription.duration_days_snapshot,
    subscription.start_date,
    subscription.end_date,
    case
      when subscription.status = 'cancelled' then 'cancelled'
      when subscription.status = 'expired' or subscription.end_date <= current_date then 'expired'
      else 'active'
    end,
    subscription.cancelled_at,
    subscription.cancel_reason,
    subscription.created_by,
    creator.full_name,
    subscription.created_at,
    subscription.updated_at
  from public.subscriptions as subscription
  join public.profiles as member on member.id = subscription.member_id
  join auth.users as auth_user on auth_user.id = subscription.member_id
  left join public.profiles as creator on creator.id = subscription.created_by
  where subscription.id = p_subscription_id;
end;
$$;

create function public.get_member_subscription_history(p_member_id uuid)
returns table (
  id uuid,
  member_id uuid,
  member_name text,
  plan_id uuid,
  plan_name text,
  plan_price numeric,
  duration_days integer,
  start_date date,
  end_date date,
  status text,
  cancelled_at timestamptz,
  cancel_reason text,
  created_by_name text,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or not public.has_permission('subscriptions.view') then
    raise exception using errcode = '42501', message = 'Subscription view permission required';
  end if;
  if p_member_id is null then
    raise exception using errcode = '22023', message = 'Invalid member id';
  end if;

  return query
  select
    subscription.id,
    subscription.member_id,
    member.full_name,
    subscription.plan_id,
    subscription.plan_name_snapshot,
    subscription.plan_price_snapshot,
    subscription.duration_days_snapshot,
    subscription.start_date,
    subscription.end_date,
    case
      when subscription.status = 'cancelled' then 'cancelled'
      when subscription.status = 'expired' or subscription.end_date <= current_date then 'expired'
      else 'active'
    end,
    subscription.cancelled_at,
    subscription.cancel_reason,
    creator.full_name,
    subscription.created_at
  from public.subscriptions as subscription
  join public.profiles as member on member.id = subscription.member_id
  left join public.profiles as creator on creator.id = subscription.created_by
  where subscription.member_id = p_member_id
  order by subscription.start_date desc, subscription.created_at desc;
end;
$$;

create function public.get_my_subscriptions()
returns table (
  id uuid,
  member_id uuid,
  member_name text,
  plan_id uuid,
  plan_name text,
  plan_price numeric,
  duration_days integer,
  start_date date,
  end_date date,
  status text,
  cancelled_at timestamptz,
  cancel_reason text,
  created_by_name text,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception using errcode = '42501', message = 'Authentication required';
  end if;

  return query
  select
    subscription.id,
    subscription.member_id,
    member.full_name,
    subscription.plan_id,
    subscription.plan_name_snapshot,
    subscription.plan_price_snapshot,
    subscription.duration_days_snapshot,
    subscription.start_date,
    subscription.end_date,
    case
      when subscription.status = 'cancelled' then 'cancelled'
      when subscription.status = 'expired' or subscription.end_date <= current_date then 'expired'
      else 'active'
    end,
    subscription.cancelled_at,
    subscription.cancel_reason,
    creator.full_name,
    subscription.created_at
  from public.subscriptions as subscription
  join public.profiles as member on member.id = subscription.member_id
  left join public.profiles as creator on creator.id = subscription.created_by
  where subscription.member_id = (select auth.uid())
  order by subscription.start_date desc, subscription.created_at desc;
end;
$$;

create function public.create_subscription_plan(
  p_name text,
  p_description text,
  p_price numeric,
  p_duration_days integer
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := pg_catalog.btrim(p_name);
  v_description text := nullif(pg_catalog.btrim(p_description), '');
  v_plan_id uuid;
begin
  if (select auth.uid()) is null or not public.has_permission('subscriptions.create') then
    raise exception using errcode = '42501', message = 'Subscription create permission required';
  end if;
  if v_name is null or pg_catalog.char_length(v_name) not between 2 and 120
     or (v_description is not null and pg_catalog.char_length(v_description) > 1000)
     or p_price is null or p_price <= 0 or p_price > 99999999.99
     or p_price <> pg_catalog.trunc(p_price, 2)
     or p_duration_days is null or p_duration_days <= 0 then
    raise exception using errcode = '22023', message = 'Invalid subscription plan';
  end if;

  insert into public.subscription_plans (name, description, price, duration_days, created_by)
  values (v_name, v_description, p_price, p_duration_days, (select auth.uid()))
  returning id into v_plan_id;
  return v_plan_id;
end;
$$;

create function public.update_subscription_plan(
  p_plan_id uuid,
  p_name text,
  p_description text,
  p_price numeric,
  p_duration_days integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := pg_catalog.btrim(p_name);
  v_description text := nullif(pg_catalog.btrim(p_description), '');
begin
  if (select auth.uid()) is null or not public.has_permission('subscriptions.create') then
    raise exception using errcode = '42501', message = 'Subscription create permission required';
  end if;
  if p_plan_id is null or v_name is null or pg_catalog.char_length(v_name) not between 2 and 120
     or (v_description is not null and pg_catalog.char_length(v_description) > 1000)
     or p_price is null or p_price <= 0 or p_price > 99999999.99
     or p_price <> pg_catalog.trunc(p_price, 2)
     or p_duration_days is null or p_duration_days <= 0 then
    raise exception using errcode = '22023', message = 'Invalid subscription plan';
  end if;

  update public.subscription_plans as plan
  set name = v_name,
      description = v_description,
      price = p_price,
      duration_days = p_duration_days,
      updated_at = now()
  where plan.id = p_plan_id;
  if not found then
    raise exception using errcode = 'P0002', message = 'Subscription plan not found';
  end if;
end;
$$;

create function public.set_subscription_plan_active(p_plan_id uuid, p_is_active boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or not public.has_permission('subscriptions.create') then
    raise exception using errcode = '42501', message = 'Subscription create permission required';
  end if;
  if p_plan_id is null or p_is_active is null then
    raise exception using errcode = '22023', message = 'Invalid subscription plan status';
  end if;

  update public.subscription_plans as plan
  set is_active = p_is_active, updated_at = now()
  where plan.id = p_plan_id;
  if not found then
    raise exception using errcode = 'P0002', message = 'Subscription plan not found';
  end if;
end;
$$;

create function public.create_subscription(
  p_member_id uuid,
  p_plan_id uuid,
  p_start_date date,
  p_replace_existing boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan public.subscription_plans%rowtype;
  v_end_date date;
  v_subscription_id uuid;
  v_has_overlap boolean;
begin
  if (select auth.uid()) is null or not public.has_permission('subscriptions.create') then
    raise exception using errcode = '42501', message = 'Subscription create permission required';
  end if;
  if p_member_id is null or p_plan_id is null or p_start_date is null or p_replace_existing is null then
    raise exception using errcode = '22023', message = 'Invalid subscription input';
  end if;

  perform 1
  from public.profiles as profile
  where profile.id = p_member_id and profile.account_status = 'active'
    and exists (
      select 1 from public.user_roles as user_role
      join public.roles as assigned_role on assigned_role.id = user_role.role_id
      where user_role.user_id = profile.id and assigned_role.role_key = 'member'
    )
    and not exists (
      select 1 from public.user_roles as staff_role
      join public.roles as privileged_role on privileged_role.id = staff_role.role_id
      where staff_role.user_id = profile.id and privileged_role.role_key in ('owner', 'admin')
    )
  for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'Member not found';
  end if;

  select plan.* into v_plan
  from public.subscription_plans as plan
  where plan.id = p_plan_id
  for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'Subscription plan not found';
  end if;
  if not v_plan.is_active then
    raise exception using errcode = 'P0001', message = 'plan_inactive';
  end if;

  v_end_date := p_start_date + v_plan.duration_days;
  select exists (
    select 1
    from public.subscriptions as subscription
    where subscription.member_id = p_member_id
      and subscription.status <> 'cancelled'
      and subscription.start_date < v_end_date
      and subscription.end_date > p_start_date
  ) into v_has_overlap;

  if v_has_overlap and not p_replace_existing then
    raise exception using errcode = 'P0001', message = 'subscription_overlap';
  end if;

  if v_has_overlap then
    update public.subscriptions as subscription
    set end_date = p_start_date,
        status = case when p_start_date <= current_date then 'expired' else 'active' end,
        updated_at = now()
    where subscription.member_id = p_member_id
      and subscription.status <> 'cancelled'
      and subscription.start_date < p_start_date
      and subscription.start_date < v_end_date
      and subscription.end_date > p_start_date;

    update public.subscriptions as subscription
    set status = 'cancelled',
        cancelled_at = now(),
        cancel_reason = 'replaced_by_new_subscription',
        updated_at = now()
    where subscription.member_id = p_member_id
      and subscription.status <> 'cancelled'
      and subscription.start_date >= p_start_date
      and subscription.start_date < v_end_date
      and subscription.end_date > p_start_date;
  end if;

  insert into public.subscriptions (
    member_id, plan_id, start_date, end_date, status, created_by,
    plan_name_snapshot, plan_price_snapshot, duration_days_snapshot
  )
  values (
    p_member_id,
    p_plan_id,
    p_start_date,
    v_end_date,
    case when v_end_date <= current_date then 'expired' else 'active' end,
    (select auth.uid()),
    v_plan.name,
    v_plan.price,
    v_plan.duration_days
  )
  returning id into v_subscription_id;

  return v_subscription_id;
end;
$$;

create function public.renew_subscription(p_subscription_id uuid, p_plan_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_previous public.subscriptions%rowtype;
  v_plan public.subscription_plans%rowtype;
  v_member_id uuid;
  v_start_date date;
  v_end_date date;
  v_subscription_id uuid;
begin
  if (select auth.uid()) is null or not public.has_permission('subscriptions.renew') then
    raise exception using errcode = '42501', message = 'Subscription renew permission required';
  end if;
  if p_subscription_id is null or p_plan_id is null then
    raise exception using errcode = '22023', message = 'Invalid renewal input';
  end if;

  select subscription.member_id into v_member_id
  from public.subscriptions as subscription
  where subscription.id = p_subscription_id;
  if not found then
    raise exception using errcode = 'P0002', message = 'Subscription not found';
  end if;

  perform 1 from public.profiles as profile where profile.id = v_member_id for update;

  select subscription.* into v_previous
  from public.subscriptions as subscription
  where subscription.id = p_subscription_id
  for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'Subscription not found';
  end if;
  if v_previous.status = 'cancelled' then
    raise exception using errcode = 'P0001', message = 'subscription_not_renewable';
  end if;

  select plan.* into v_plan
  from public.subscription_plans as plan
  where plan.id = p_plan_id
  for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'Subscription plan not found';
  end if;
  if not v_plan.is_active then
    raise exception using errcode = 'P0001', message = 'plan_inactive';
  end if;

  v_start_date := case
    when v_previous.end_date <= current_date then current_date
    else v_previous.end_date
  end;
  v_end_date := v_start_date + v_plan.duration_days;

  if exists (
    select 1
    from public.subscriptions as subscription
    where subscription.member_id = v_previous.member_id
      and subscription.id <> v_previous.id
      and subscription.status <> 'cancelled'
      and subscription.start_date < v_end_date
      and subscription.end_date > v_start_date
  ) then
    raise exception using errcode = 'P0001', message = 'subscription_overlap';
  end if;

  insert into public.subscriptions (
    member_id, plan_id, start_date, end_date, status, created_by,
    plan_name_snapshot, plan_price_snapshot, duration_days_snapshot
  )
  values (
    v_previous.member_id,
    p_plan_id,
    v_start_date,
    v_end_date,
    case when v_end_date <= current_date then 'expired' else 'active' end,
    (select auth.uid()),
    v_plan.name,
    v_plan.price,
    v_plan.duration_days
  )
  returning id into v_subscription_id;

  return v_subscription_id;
end;
$$;

create function public.cancel_subscription(p_subscription_id uuid, p_cancel_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reason text := nullif(pg_catalog.btrim(p_cancel_reason), '');
  v_member_id uuid;
  v_status text;
  v_end_date date;
begin
  if (select auth.uid()) is null or not public.has_permission('subscriptions.cancel') then
    raise exception using errcode = '42501', message = 'Subscription cancel permission required';
  end if;
  if p_subscription_id is null or (v_reason is not null and pg_catalog.char_length(v_reason) > 500) then
    raise exception using errcode = '22023', message = 'Invalid cancellation input';
  end if;

  select subscription.member_id
  into v_member_id
  from public.subscriptions as subscription
  where subscription.id = p_subscription_id;
  if not found then
    raise exception using errcode = 'P0002', message = 'Subscription not found';
  end if;

  perform 1 from public.profiles as profile where profile.id = v_member_id for update;

  select subscription.status, subscription.end_date
  into v_status, v_end_date
  from public.subscriptions as subscription
  where subscription.id = p_subscription_id
  for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'Subscription not found';
  end if;
  if v_status in ('cancelled', 'expired') or v_end_date <= current_date then
    raise exception using errcode = 'P0001', message = 'subscription_not_cancellable';
  end if;

  update public.subscriptions as subscription
  set status = 'cancelled',
      cancelled_at = now(),
      cancel_reason = v_reason,
      updated_at = now()
  where subscription.id = p_subscription_id;
end;
$$;

create function public.refresh_subscription_statuses()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_updated_count integer;
begin
  if (select auth.uid()) is null or not public.has_permission('subscriptions.view') then
    raise exception using errcode = '42501', message = 'Subscription view permission required';
  end if;

  update public.subscriptions as subscription
  set status = 'expired', updated_at = now()
  where subscription.status = 'active'
    and subscription.end_date <= current_date;
  get diagnostics v_updated_count = row_count;
  return v_updated_count;
end;
$$;

revoke all on function public.get_subscription_plans(boolean) from public, anon, authenticated, service_role;
revoke all on function public.search_subscription_members(text) from public, anon, authenticated, service_role;
revoke all on function public.get_subscriptions(text, uuid, text, integer, integer) from public, anon, authenticated, service_role;
revoke all on function public.get_subscription_detail(uuid) from public, anon, authenticated, service_role;
revoke all on function public.get_member_subscription_history(uuid) from public, anon, authenticated, service_role;
revoke all on function public.get_my_subscriptions() from public, anon, authenticated, service_role;
revoke all on function public.create_subscription_plan(text, text, numeric, integer) from public, anon, authenticated, service_role;
revoke all on function public.update_subscription_plan(uuid, text, text, numeric, integer) from public, anon, authenticated, service_role;
revoke all on function public.set_subscription_plan_active(uuid, boolean) from public, anon, authenticated, service_role;
revoke all on function public.create_subscription(uuid, uuid, date, boolean) from public, anon, authenticated, service_role;
revoke all on function public.renew_subscription(uuid, uuid) from public, anon, authenticated, service_role;
revoke all on function public.cancel_subscription(uuid, text) from public, anon, authenticated, service_role;
revoke all on function public.refresh_subscription_statuses() from public, anon, authenticated, service_role;

grant execute on function public.get_subscription_plans(boolean) to authenticated;
grant execute on function public.search_subscription_members(text) to authenticated;
grant execute on function public.get_subscriptions(text, uuid, text, integer, integer) to authenticated;
grant execute on function public.get_subscription_detail(uuid) to authenticated;
grant execute on function public.get_member_subscription_history(uuid) to authenticated;
grant execute on function public.get_my_subscriptions() to authenticated;
grant execute on function public.create_subscription_plan(text, text, numeric, integer) to authenticated;
grant execute on function public.update_subscription_plan(uuid, text, text, numeric, integer) to authenticated;
grant execute on function public.set_subscription_plan_active(uuid, boolean) to authenticated;
grant execute on function public.create_subscription(uuid, uuid, date, boolean) to authenticated;
grant execute on function public.renew_subscription(uuid, uuid) to authenticated;
grant execute on function public.cancel_subscription(uuid, text) to authenticated;
grant execute on function public.refresh_subscription_statuses() to authenticated;

commit;
