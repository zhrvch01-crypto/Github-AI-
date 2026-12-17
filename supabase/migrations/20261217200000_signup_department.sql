-- =============================================================================
-- Department at sign-up
--
--   * Logged-out visitors (anon) may READ departments, so the sign-up form can
--     show a department dropdown. Read only: no insert, update or delete.
--   * handle_new_user() also saves department_id from the sign-up data
--     (options.data.department_id), but only if it is a valid id of an
--     existing department; anything else is saved as NULL.
--   * The role is still always 'employee'.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- departments: read access for logged-out visitors
-- -----------------------------------------------------------------------------

grant select on table public.departments to anon;

-- Anyone, logged in or not, can read the list of departments.
create policy "Visitors can read departments"
  on public.departments for select
  to anon
  using (true);


-- -----------------------------------------------------------------------------
-- New users: save full_name and department_id, always role 'employee'.
-- Sign-up data is sent by the browser and can contain anything, so
-- department_id is only accepted when it is a well-formed uuid of a row that
-- exists in departments. Any role in the sign-up data is ignored.
-- The existing on_auth_user_created trigger keeps using this function.
-- -----------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_department_text text := nullif(btrim(new.raw_user_meta_data ->> 'department_id'), '');
  v_department_id   uuid;
begin
  if v_department_text ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    select d.id
      into v_department_id
      from public.departments d
     where d.id = v_department_text::uuid;
    -- No matching department: v_department_id stays NULL.
  end if;

  insert into public.profiles (id, full_name, department_id, role)
  values (
    new.id,
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    v_department_id,
    'employee'
  );
  return new;
end;
$$;
