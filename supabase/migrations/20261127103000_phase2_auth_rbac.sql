begin;

create table public.roles (
  id uuid primary key default gen_random_uuid(),
  role_key text not null unique check (role_key in ('owner', 'admin', 'member')),
  created_at timestamptz not null default now()
);

create table public.permissions (
  id uuid primary key default gen_random_uuid(),
  permission_key text not null unique,
  feature_key text not null,
  admin_assignable boolean not null default true,
  created_at timestamptz not null default now(),
  constraint permissions_key_format check (permission_key ~ '^[a-z_]+\.[a-z_]+$')
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 1 and 120),
  phone text not null default ''
    check (char_length(phone) <= 32)
    check (phone = '' or phone ~ '^\+?[0-9[:space:]()-]{7,32}$'),
  avatar_url text check (avatar_url is null or char_length(avatar_url) <= 2048),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role_id uuid not null references public.roles(id) on delete restrict,
  assigned_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (user_id, role_id)
);

create table public.role_permissions (
  role_id uuid not null references public.roles(id) on delete cascade,
  permission_id uuid not null references public.permissions(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (role_id, permission_id)
);

create index user_roles_role_id_idx on public.user_roles(role_id);
create index role_permissions_permission_id_idx on public.role_permissions(permission_id);
create index profiles_created_at_idx on public.profiles(created_at desc);

insert into public.roles (role_key)
values ('owner'), ('admin'), ('member');

insert into public.permissions (permission_key, feature_key, admin_assignable)
values
  ('members.view', 'members', true),
  ('members.create', 'members', true),
  ('members.update', 'members', true),
  ('members.delete', 'members', true),
  ('subscriptions.view', 'subscriptions', true),
  ('subscriptions.create', 'subscriptions', true),
  ('subscriptions.renew', 'subscriptions', true),
  ('subscriptions.cancel', 'subscriptions', true),
  ('payments.view', 'payments', true),
  ('payments.create', 'payments', true),
  ('announcements.view', 'announcements', true),
  ('announcements.create', 'announcements', true),
  ('announcements.update', 'announcements', true),
  ('announcements.delete', 'announcements', true),
  ('notifications.view', 'notifications', true),
  ('notifications.manage', 'notifications', true),
  ('roles.view', 'roles', false),
  ('roles.manage', 'roles', false),
  ('permissions.view', 'permissions', false),
  ('permissions.manage', 'permissions', false),
  ('reports.view', 'reports', true),
  ('audit_logs.view', 'audit_logs', false),
  ('settings.view', 'settings', true),
  ('settings.manage', 'settings', true);

insert into public.role_permissions (role_id, permission_id)
select roles.id, permissions.id
from public.roles
cross join public.permissions
where roles.role_key = 'owner';

insert into public.role_permissions (role_id, permission_id)
select roles.id, permissions.id
from public.roles
cross join public.permissions
where roles.role_key = 'admin'
  and permissions.admin_assignable;

insert into public.role_permissions (role_id, permission_id)
select roles.id, permissions.id
from public.roles
join public.permissions
  on permissions.permission_key in ('announcements.view', 'notifications.view')
where roles.role_key = 'member';

create function public.set_profile_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_profile_updated_at();

create function public.create_profile_for_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  member_role_id uuid;
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    coalesce(
      nullif(pg_catalog.btrim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(pg_catalog.split_part(coalesce(new.email, ''), '@', 1), ''),
      'Gym member'
    ),
    coalesce(pg_catalog.btrim(new.raw_user_meta_data ->> 'phone'), '')
  );

  select id
  into member_role_id
  from public.roles
  where role_key = 'member';

  if member_role_id is null then
    raise exception 'Member role is not initialized';
  end if;

  insert into public.user_roles (user_id, role_id)
  values (new.id, member_role_id);

  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.create_profile_for_auth_user();

create function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles as user_role
    join public.roles as role on role.id = user_role.role_id
    where user_role.user_id = (select auth.uid())
      and role.role_key = 'owner'
  );
$$;

create function public.has_permission(required_permission text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
    and (
      (select public.is_owner())
      or exists (
      select 1
      from public.user_roles as user_role
      join public.role_permissions as role_permission
        on role_permission.role_id = user_role.role_id
      join public.permissions as permission
        on permission.id = role_permission.permission_id
      where user_role.user_id = (select auth.uid())
        and permission.permission_key = required_permission
      )
    );
$$;

create function public.get_my_permissions()
returns table (permission_key text)
language sql
stable
security definer
set search_path = ''
as $$
  select permission.permission_key
  from public.permissions as permission
  where (select public.is_owner())
  union
  select permission.permission_key
  from public.user_roles as user_role
  join public.role_permissions as role_permission
    on role_permission.role_id = user_role.role_id
  join public.permissions as permission
    on permission.id = role_permission.permission_id
  where user_role.user_id = (select auth.uid())
  order by permission.permission_key;
$$;

create function public.get_admin_permissions()
returns text[]
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  admin_role_id uuid;
  selected_permissions text[];
begin
  if (select auth.uid()) is null or not public.is_owner() then
    raise exception using errcode = '42501', message = 'Owner access required';
  end if;

  select id into admin_role_id
  from public.roles
  where role_key = 'admin';

  select coalesce(
    pg_catalog.array_agg(permission.permission_key order by permission.permission_key),
    array[]::text[]
  )
  into selected_permissions
  from public.role_permissions as role_permission
  join public.permissions as permission on permission.id = role_permission.permission_id
  where role_permission.role_id = admin_role_id;

  return selected_permissions;
end;
$$;

create function public.get_role_management_users()
returns table (
  user_id uuid,
  full_name text,
  phone text,
  is_admin boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or not public.is_owner() then
    raise exception using errcode = '42501', message = 'Owner access required';
  end if;

  return query
  select
    profile.id,
    profile.full_name,
    profile.phone,
    coalesce(pg_catalog.bool_or(role.role_key = 'admin'), false)
  from public.profiles as profile
  left join public.user_roles as user_role on user_role.user_id = profile.id
  left join public.roles as role on role.id = user_role.role_id
  join auth.users as auth_user on auth_user.id = profile.id
    and auth_user.email_confirmed_at is not null
  where not exists (
    select 1
    from public.user_roles as owner_assignment
    join public.roles as owner_role on owner_role.id = owner_assignment.role_id
    where owner_assignment.user_id = profile.id
      and owner_role.role_key = 'owner'
  )
  group by profile.id
  order by profile.created_at desc;
end;
$$;

create function public.set_admin_assignment(target_user_id uuid, assign_admin boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  admin_role_id uuid;
begin
  if (select auth.uid()) is null or not public.is_owner() then
    raise exception using errcode = '42501', message = 'Owner access required';
  end if;

  if target_user_id is null or target_user_id = (select auth.uid()) then
    raise exception using errcode = '22023', message = 'Invalid target user';
  end if;

  if not exists (
       select 1 from auth.users
       where id = target_user_id and email_confirmed_at is not null
     )
     or exists (
       select 1
       from public.user_roles as user_role
       join public.roles as role on role.id = user_role.role_id
       where user_role.user_id = target_user_id
         and role.role_key = 'owner'
     ) then
    raise exception using errcode = '22023', message = 'Invalid target user';
  end if;

  select id into admin_role_id
  from public.roles
  where role_key = 'admin';

  if assign_admin then
    insert into public.user_roles (user_id, role_id, assigned_by)
    values (target_user_id, admin_role_id, (select auth.uid()))
    on conflict (user_id, role_id) do nothing;
  else
    delete from public.user_roles
    where user_id = target_user_id
      and role_id = admin_role_id;
  end if;
end;
$$;

create function public.set_admin_permissions(selected_permission_keys text[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  admin_role_id uuid;
  permission_keys text[] := coalesce(selected_permission_keys, array[]::text[]);
begin
  if (select auth.uid()) is null or not public.is_owner() then
    raise exception using errcode = '42501', message = 'Owner access required';
  end if;

  if exists (
    select 1
    from pg_catalog.unnest(permission_keys) as requested(permission_key)
    left join public.permissions as permission
      on permission.permission_key = requested.permission_key
    where permission.id is null or not permission.admin_assignable
  ) then
    raise exception using errcode = '22023', message = 'Invalid admin permission';
  end if;

  select id into admin_role_id
  from public.roles
  where role_key = 'admin';

  delete from public.role_permissions
  where role_id = admin_role_id;

  insert into public.role_permissions (role_id, permission_id)
  select admin_role_id, permission.id
  from public.permissions as permission
  where permission.permission_key = any(permission_keys)
  on conflict (role_id, permission_id) do nothing;
end;
$$;

create function public.prevent_role_key_changes()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.role_key = 'owner' then
    raise exception 'The Owner role is protected';
  end if;

  if tg_op = 'UPDATE' and new.role_key is distinct from old.role_key then
    raise exception 'Role keys are immutable';
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger roles_protect_owner
before update or delete on public.roles
for each row execute function public.prevent_role_key_changes();

create function public.prevent_owner_permission_changes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  protected_role_id uuid;
begin
  protected_role_id := case when tg_op = 'DELETE' then old.role_id else new.role_id end;

  if exists (
    select 1 from public.roles
    where id = protected_role_id and role_key = 'owner'
  ) then
    raise exception 'Owner permissions are protected';
  end if;

  if tg_op = 'UPDATE' and exists (
    select 1 from public.roles
    where id = old.role_id and role_key = 'owner'
  ) then
    raise exception 'Owner permissions are protected';
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger role_permissions_protect_owner
before insert or update or delete on public.role_permissions
for each row execute function public.prevent_owner_permission_changes();

create function public.protect_owner_assignments()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  affected_role_id uuid;
  owner_count integer;
begin
  affected_role_id := case when tg_op = 'DELETE' then old.role_id else new.role_id end;

  if tg_op = 'INSERT' and exists (
    select 1 from public.roles
    where id = affected_role_id and role_key = 'owner'
  ) and coalesce(pg_catalog.current_setting('gym.bootstrap_owner', true), '') <> 'enabled' then
    raise exception 'Owner may only be assigned by the trusted bootstrap operation';
  end if;

  if tg_op = 'UPDATE' and (
    exists (select 1 from public.roles where id = old.role_id and role_key = 'owner')
    or exists (select 1 from public.roles where id = new.role_id and role_key = 'owner')
  ) then
    raise exception 'Owner assignments cannot be changed';
  end if;

  if tg_op = 'DELETE' and exists (
    select 1 from public.roles
    where id = old.role_id and role_key = 'owner'
  ) then
    perform 1 from public.roles where id = old.role_id for update;

    select count(*) into owner_count
    from public.user_roles
    where role_id = old.role_id;

    if owner_count <= 1 then
      raise exception 'The last Owner cannot be removed';
    end if;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger user_roles_protect_owner
before insert or update or delete on public.user_roles
for each row execute function public.protect_owner_assignments();

create function public.bootstrap_first_owner(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner_role_id uuid;
  member_role_id uuid;
  existing_owner_id uuid;
begin
  if session_user <> 'postgres' then
    raise exception using errcode = '42501', message = 'Run this operation from the trusted Supabase SQL Editor';
  end if;

  if target_user_id is null or not exists (
    select 1
    from auth.users
    where id = target_user_id
      and email_confirmed_at is not null
  ) then
    raise exception using errcode = '22023', message = 'Target must be an existing email-confirmed Auth user';
  end if;

  select id into owner_role_id
  from public.roles
  where role_key = 'owner'
  for update;

  if owner_role_id is null then
    raise exception 'Owner role is not initialized';
  end if;

  select user_id into existing_owner_id
  from public.user_roles
  where role_id = owner_role_id
  limit 1;

  if existing_owner_id is not null then
    if existing_owner_id = target_user_id then
      return;
    end if;
    raise exception 'Owner has already been initialized';
  end if;

  select id into member_role_id
  from public.roles
  where role_key = 'member';

  perform pg_catalog.set_config('gym.bootstrap_owner', 'enabled', true);

  delete from public.user_roles
  where user_id = target_user_id and role_id = member_role_id;

  insert into public.user_roles (user_id, role_id)
  values (target_user_id, owner_role_id);
end;
$$;

alter table public.profiles enable row level security;
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.user_roles enable row level security;
alter table public.role_permissions enable row level security;

create policy profiles_select_self_or_owner
on public.profiles for select to authenticated
using (id = (select auth.uid()) or (select public.is_owner()));

create policy profiles_update_self_or_owner
on public.profiles for update to authenticated
using (id = (select auth.uid()) or (select public.is_owner()))
with check (id = (select auth.uid()) or (select public.is_owner()));

create policy roles_select_assigned_or_owner
on public.roles for select to authenticated
using (
  (select public.is_owner())
  or exists (
    select 1 from public.user_roles as user_role
    where user_role.role_id = roles.id
      and user_role.user_id = (select auth.uid())
  )
);

create policy permissions_select_authenticated
on public.permissions for select to authenticated
using ((select auth.uid()) is not null);

create policy user_roles_select_self_or_owner
on public.user_roles for select to authenticated
using (user_id = (select auth.uid()) or (select public.is_owner()));

create policy role_permissions_select_assigned_or_owner
on public.role_permissions for select to authenticated
using (
  (select public.is_owner())
  or exists (
    select 1 from public.user_roles as user_role
    where user_role.role_id = role_permissions.role_id
      and user_role.user_id = (select auth.uid())
  )
);

revoke all on table public.profiles, public.roles, public.permissions,
  public.user_roles, public.role_permissions from public, anon, authenticated;

grant select on public.profiles, public.roles, public.permissions,
  public.user_roles, public.role_permissions to authenticated;
grant update (full_name, phone, avatar_url) on public.profiles to authenticated;

revoke all on function public.set_profile_updated_at() from public, anon, authenticated;
revoke all on function public.create_profile_for_auth_user() from public, anon, authenticated;
revoke all on function public.prevent_role_key_changes() from public, anon, authenticated;
revoke all on function public.prevent_owner_permission_changes() from public, anon, authenticated;
revoke all on function public.protect_owner_assignments() from public, anon, authenticated;
revoke all on function public.is_owner() from public, anon, authenticated;
revoke all on function public.has_permission(text) from public, anon, authenticated;
revoke all on function public.get_my_permissions() from public, anon, authenticated;
revoke all on function public.get_admin_permissions() from public, anon, authenticated;
revoke all on function public.get_role_management_users() from public, anon, authenticated;
revoke all on function public.set_admin_assignment(uuid, boolean) from public, anon, authenticated;
revoke all on function public.set_admin_permissions(text[]) from public, anon, authenticated;
revoke all on function public.bootstrap_first_owner(uuid) from public, anon, authenticated, service_role;

grant execute on function public.is_owner() to authenticated;
grant execute on function public.has_permission(text) to authenticated;
grant execute on function public.get_my_permissions() to authenticated;
grant execute on function public.get_admin_permissions() to authenticated;
grant execute on function public.get_role_management_users() to authenticated;
grant execute on function public.set_admin_assignment(uuid, boolean) to authenticated;
grant execute on function public.set_admin_permissions(text[]) to authenticated;
grant execute on function public.bootstrap_first_owner(uuid) to postgres;

commit;
