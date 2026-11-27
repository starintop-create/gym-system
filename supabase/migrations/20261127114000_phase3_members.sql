begin;

alter table public.profiles
  add column account_status text not null default 'active'
  constraint profiles_account_status_check
  check (account_status in ('active', 'suspended', 'deactivated'));

comment on column public.profiles.account_status is
  'Administrative status only; this flag does not block Supabase Auth login.';

create index profiles_account_status_created_at_idx
  on public.profiles (account_status, created_at desc);

create function public.get_members(
  "search" text default null,
  "status" text default null,
  "role" text default null,
  "limit" integer default 20,
  "offset" integer default 0
)
returns table (
  user_id uuid,
  full_name text,
  phone text,
  email text,
  roles text[],
  account_status text,
  created_at timestamptz,
  updated_at timestamptz,
  total_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_search text := $1;
  v_status text := $2;
  v_role text := $3;
  v_limit integer := $4;
  v_offset integer := $5;
begin
  if (select auth.uid()) is null or not public.has_permission('members.view') then
    raise exception using errcode = '42501', message = 'Member view permission required';
  end if;

  if v_limit is null or v_limit < 1 or v_limit > 100
     or v_offset is null or v_offset < 0 then
    raise exception using errcode = '22023', message = 'Invalid pagination';
  end if;

  if v_status is not null
     and v_status not in ('active', 'suspended', 'deactivated') then
    raise exception using errcode = '22023', message = 'Invalid account status';
  end if;

  if v_role is not null and v_role not in ('owner', 'admin', 'member') then
    raise exception using errcode = '22023', message = 'Invalid role';
  end if;

  return query
  with filtered as materialized (
    select
      profile.id as user_id,
      profile.full_name,
      profile.phone,
      auth_user.email::text as email,
      coalesce(
        pg_catalog.array_agg(distinct assigned_role.role_key order by assigned_role.role_key)
          filter (where assigned_role.role_key is not null),
        array[]::text[]
      ) as roles,
      profile.account_status,
      profile.created_at,
      profile.updated_at
    from public.profiles as profile
    join auth.users as auth_user on auth_user.id = profile.id
    left join public.user_roles as user_role on user_role.user_id = profile.id
    left join public.roles as assigned_role on assigned_role.id = user_role.role_id
    where (v_status is null or profile.account_status = v_status)
      and (
        v_search is null
        or profile.full_name ilike '%' || v_search || '%'
        or profile.phone ilike '%' || v_search || '%'
        or auth_user.email ilike '%' || v_search || '%'
      )
      and (
        v_role is null
        or exists (
          select 1
          from public.user_roles as filtered_user_role
          join public.roles as filtered_role on filtered_role.id = filtered_user_role.role_id
          where filtered_user_role.user_id = profile.id
            and filtered_role.role_key = v_role
        )
      )
    group by profile.id, auth_user.email
  ),
  page as materialized (
    select *
    from filtered
    order by filtered.created_at desc, filtered.user_id
    limit v_limit
    offset v_offset
  ),
  total as (
    select pg_catalog.count(*) as total_count
    from filtered
  ),
  result_rows as (
    select
      page.user_id,
      page.full_name,
      page.phone,
      page.email,
      page.roles,
      page.account_status,
      page.created_at,
      page.updated_at,
      total.total_count,
      false as is_empty_page
    from page
    cross join total
    union all
    select
      null::uuid,
      null::text,
      null::text,
      null::text,
      null::text[],
      null::text,
      null::timestamptz,
      null::timestamptz,
      total.total_count,
      true as is_empty_page
    from total
    where not exists (select 1 from page)
  )
  select
    result_rows.user_id,
    result_rows.full_name,
    result_rows.phone,
    result_rows.email,
    result_rows.roles,
    result_rows.account_status,
    result_rows.created_at,
    result_rows.updated_at,
    result_rows.total_count
  from result_rows
  order by result_rows.is_empty_page, result_rows.created_at desc, result_rows.user_id;
end;
$$;

create function public.get_member_detail(target_user_id uuid)
returns table (
  user_id uuid,
  full_name text,
  phone text,
  email text,
  roles text[],
  account_status text,
  created_at timestamptz,
  updated_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or not public.has_permission('members.view') then
    raise exception using errcode = '42501', message = 'Member view permission required';
  end if;

  return query
  select
    profile.id,
    profile.full_name,
    profile.phone,
    auth_user.email::text,
    coalesce(
      pg_catalog.array_agg(distinct role.role_key order by role.role_key)
        filter (where role.role_key is not null),
      array[]::text[]
    ),
    profile.account_status,
    profile.created_at,
    profile.updated_at
  from public.profiles as profile
  join auth.users as auth_user on auth_user.id = profile.id
  left join public.user_roles as user_role on user_role.user_id = profile.id
  left join public.roles as role on role.id = user_role.role_id
  where profile.id = target_user_id
  group by profile.id, auth_user.email;
end;
$$;

create function public.update_member(
  target_user_id uuid,
  member_full_name text,
  member_phone text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  normalized_name text := pg_catalog.btrim(member_full_name);
  normalized_phone text := pg_catalog.btrim(member_phone);
begin
  if (select auth.uid()) is null or not public.has_permission('members.update') then
    raise exception using errcode = '42501', message = 'Member update permission required';
  end if;

  if target_user_id is null
     or normalized_name is null
     or pg_catalog.char_length(normalized_name) not between 2 and 120
     or normalized_phone is null
     or normalized_phone !~ '^\+?[0-9[:space:]()-]{7,32}$' then
    raise exception using errcode = '22023', message = 'Invalid member details';
  end if;

  if not public.is_owner() and exists (
    select 1
    from public.user_roles as user_role
    join public.roles as role on role.id = user_role.role_id
    where user_role.user_id = target_user_id
      and role.role_key = 'owner'
  ) then
    raise exception using errcode = '42501', message = 'Owner profiles require Owner access';
  end if;

  update public.profiles
  set full_name = normalized_name,
      phone = normalized_phone
  where id = target_user_id;

  if not found then
    raise exception using errcode = 'P0002', message = 'Member not found';
  end if;
end;
$$;

create function public.set_member_status(
  target_user_id uuid,
  selected_status text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or not public.has_permission('members.update') then
    raise exception using errcode = '42501', message = 'Member update permission required';
  end if;

  if target_user_id is null
     or selected_status is null
     or selected_status not in ('active', 'suspended', 'deactivated') then
    raise exception using errcode = '22023', message = 'Invalid account status';
  end if;

  if target_user_id = (select auth.uid()) then
    raise exception using errcode = '42501', message = 'You cannot change your own account status';
  end if;

  if exists (
    select 1
    from public.user_roles as user_role
    join public.roles as role on role.id = user_role.role_id
    where user_role.user_id = target_user_id
      and role.role_key = 'owner'
  ) then
    raise exception using errcode = '42501', message = 'Owner status cannot be changed';
  end if;

  update public.profiles
  set account_status = selected_status
  where id = target_user_id;

  if not found then
    raise exception using errcode = 'P0002', message = 'Member not found';
  end if;
end;
$$;

revoke all on function public.get_members(text, text, text, integer, integer)
  from public, anon, authenticated, service_role;
revoke all on function public.get_member_detail(uuid)
  from public, anon, authenticated, service_role;
revoke all on function public.update_member(uuid, text, text)
  from public, anon, authenticated, service_role;
revoke all on function public.set_member_status(uuid, text)
  from public, anon, authenticated, service_role;

grant execute on function public.get_members(text, text, text, integer, integer) to authenticated;
grant execute on function public.get_member_detail(uuid) to authenticated;
grant execute on function public.update_member(uuid, text, text) to authenticated;
grant execute on function public.set_member_status(uuid, text) to authenticated;

commit;
