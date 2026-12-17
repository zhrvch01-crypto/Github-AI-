-- =============================================================================
-- Database schema: departments, profiles, use_cases
--
-- Security model (see CLAUDE.md):
--   * Row Level Security on every table; all policies apply to `authenticated`
--     only, so logged-out visitors (`anon`) get nothing.
--   * Employees read, create, edit and delete only their own use cases, and can
--     never change status or manager_comment (enforced by a trigger).
--   * Managers read all use cases and update status and manager_comment.
--   * New profiles always get role 'employee'; users cannot change their role.
--   * Every logged-in user can read departments.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- Tables
-- -----------------------------------------------------------------------------

create table public.departments (
  id         uuid        primary key default gen_random_uuid(),
  name       text        not null,
  created_at timestamptz not null default now(),
  constraint departments_name_key       unique (name),
  constraint departments_name_not_empty check (btrim(name) <> '')
);

create table public.profiles (
  id            uuid        primary key references auth.users (id) on delete cascade,
  full_name     text,
  department_id uuid        references public.departments (id) on delete set null,
  role          text        not null default 'employee',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint profiles_role_check check (role in ('employee', 'manager'))
);

create table public.use_cases (
  id                   uuid         primary key default gen_random_uuid(),
  user_id              uuid         not null default auth.uid()
                                    references public.profiles (id) on delete cascade,
  department_id        uuid         not null
                                    references public.departments (id) on delete restrict,
  title                text         not null,
  problem              text         not null,
  ai_tool              text         not null,
  hours_saved_per_week numeric(5,1),
  status               text         not null default 'Idea',
  manager_comment      text,
  created_at           timestamptz  not null default now(),
  updated_at           timestamptz  not null default now(),
  constraint use_cases_title_not_empty   check (btrim(title) <> ''),
  constraint use_cases_problem_not_empty check (btrim(problem) <> ''),
  constraint use_cases_ai_tool_check
    check (ai_tool in ('ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other')),
  constraint use_cases_hours_saved_check check (hours_saved_per_week >= 0),
  constraint use_cases_status_check
    check (status in ('Idea', 'Testing', 'In use', 'Rejected'))
);

create index use_cases_user_id_idx       on public.use_cases (user_id);
create index use_cases_department_id_idx on public.use_cases (department_id);
create index use_cases_status_idx        on public.use_cases (status);
create index profiles_department_id_idx  on public.profiles (department_id);


-- -----------------------------------------------------------------------------
-- Table privileges
-- RLS decides which rows; these grants decide which actions are possible at all.
-- Set explicitly rather than relying on Supabase's default grants.
-- -----------------------------------------------------------------------------

revoke all on table public.departments, public.profiles, public.use_cases from anon;
revoke all on table public.departments, public.profiles, public.use_cases from authenticated;

grant select                         on table public.departments to authenticated;
grant select, update                 on table public.profiles    to authenticated;
grant select, insert, update, delete on table public.use_cases   to authenticated;


-- -----------------------------------------------------------------------------
-- Helper: is_manager()
-- SECURITY DEFINER so it reads profiles without going through RLS; otherwise
-- the manager policy on profiles would query profiles and loop forever.
-- Fixed (empty) search_path so every name is schema-qualified and cannot be
-- hijacked.
-- -----------------------------------------------------------------------------

create function public.is_manager()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'manager'
  );
$$;

revoke execute on function public.is_manager() from public, anon;
grant  execute on function public.is_manager() to authenticated;


-- -----------------------------------------------------------------------------
-- updated_at: set automatically on every update
-- -----------------------------------------------------------------------------

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger use_cases_set_updated_at
  before update on public.use_cases
  for each row execute function public.set_updated_at();


-- -----------------------------------------------------------------------------
-- New users: create a profile automatically, always with role 'employee'.
-- full_name comes from the sign-up metadata; any role in the metadata is ignored.
-- -----------------------------------------------------------------------------

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    'employee'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- -----------------------------------------------------------------------------
-- profiles: app users can never change a role.
-- Only requests from the app (roles anon/authenticated) are checked, so roles
-- can still be changed in the Supabase dashboard or SQL editor.
-- -----------------------------------------------------------------------------

create function public.prevent_role_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated')
     and new.role is distinct from old.role then
    raise exception 'You are not allowed to change a role.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger profiles_prevent_role_change
  before update on public.profiles
  for each row execute function public.prevent_role_change();


-- -----------------------------------------------------------------------------
-- use_cases: column rules that RLS cannot express.
--   INSERT by an employee: status forced to 'Idea', manager_comment emptied.
--   UPDATE by anyone:      id, user_id and created_at cannot change.
--   UPDATE by an employee: status and manager_comment cannot change.
--   UPDATE by a manager on someone else's use case: only status and
--                          manager_comment may change.
-- Managers may change everything on their own use cases, including status.
-- Changes made in the dashboard / SQL editor are not checked.
-- -----------------------------------------------------------------------------

create function public.guard_use_case_changes()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_is_manager boolean;
begin
  if current_user not in ('anon', 'authenticated') then
    return new;
  end if;

  v_is_manager := public.is_manager();

  if tg_op = 'INSERT' then
    if not v_is_manager then
      new.status          := 'Idea';
      new.manager_comment := null;
    end if;
    return new;
  end if;

  -- UPDATE
  if new.id is distinct from old.id
     or new.user_id is distinct from old.user_id
     or new.created_at is distinct from old.created_at then
    raise exception 'id, user_id and created_at cannot be changed.'
      using errcode = '42501';
  end if;

  if not v_is_manager then
    if new.status is distinct from old.status
       or new.manager_comment is distinct from old.manager_comment then
      raise exception 'Only managers can change status or manager_comment.'
        using errcode = '42501';
    end if;
  elsif old.user_id is distinct from (select auth.uid()) then
    if new.department_id        is distinct from old.department_id
       or new.title                is distinct from old.title
       or new.problem              is distinct from old.problem
       or new.ai_tool              is distinct from old.ai_tool
       or new.hours_saved_per_week is distinct from old.hours_saved_per_week then
      raise exception 'Managers can only change status and manager_comment on other people''s use cases.'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

create trigger use_cases_guard_changes
  before insert or update on public.use_cases
  for each row execute function public.guard_use_case_changes();


-- -----------------------------------------------------------------------------
-- Row Level Security
-- Several policies for the same action are OR'ed: a row is allowed if any passes.
-- Actions without a policy are blocked.
-- -----------------------------------------------------------------------------

alter table public.departments enable row level security;
alter table public.profiles    enable row level security;
alter table public.use_cases   enable row level security;

-- departments ---------------------------------------------------------------
-- Every logged-in user can read the department list. Nobody can change it from
-- the app (no insert/update/delete policies); manage it in the dashboard.
create policy "Logged-in users can read departments"
  on public.departments for select
  to authenticated
  using (true);

-- profiles ------------------------------------------------------------------
-- You can see your own profile.
create policy "Users can read their own profile"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()));

-- Managers can see every profile.
create policy "Managers can read all profiles"
  on public.profiles for select
  to authenticated
  using ((select public.is_manager()));

-- You can edit your own profile (the role trigger blocks role changes).
-- No insert/delete policies: profiles are created at sign-up by
-- handle_new_user() and removed when the auth user is deleted.
create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- use_cases -----------------------------------------------------------------
-- Employees see only their own use cases.
create policy "Users can read their own use cases"
  on public.use_cases for select
  to authenticated
  using (user_id = (select auth.uid()));

-- Managers see all use cases.
create policy "Managers can read all use cases"
  on public.use_cases for select
  to authenticated
  using ((select public.is_manager()));

-- You can create use cases, only in your own name.
create policy "Users can create their own use cases"
  on public.use_cases for insert
  to authenticated
  with check (user_id = (select auth.uid()));

-- You can edit your own use cases (the guard trigger blocks status and
-- manager_comment for employees).
create policy "Users can update their own use cases"
  on public.use_cases for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Managers can update any use case (the guard trigger limits them to status
-- and manager_comment on other people's rows).
create policy "Managers can update all use cases"
  on public.use_cases for update
  to authenticated
  using ((select public.is_manager()))
  with check ((select public.is_manager()));

-- You can delete your own use cases. Managers cannot delete other people's.
create policy "Users can delete their own use cases"
  on public.use_cases for delete
  to authenticated
  using (user_id = (select auth.uid()));


-- -----------------------------------------------------------------------------
-- Seed data
-- -----------------------------------------------------------------------------

insert into public.departments (name)
values ('Sales'), ('Marketing'), ('Finance'), ('HR'), ('IT')
on conflict (name) do nothing;
