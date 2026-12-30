-- Level One English: tables, access rules and date editing.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create type public.user_role as enum ('student', 'instructor');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'student',
  login_id text not null unique,            -- student ID, or work ID for instructors
  full_name text not null,
  group_name text,
  must_change_password boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.course_settings (
  id smallint primary key default 1 check (id = 1),
  title text not null,
  college text not null,
  term text not null,
  coursebook text not null,
  programme text not null check (programme in ('foundation', 'post-foundation')),
  level text not null,
  hours_per_week smallint not null,
  pass_mark smallint not null check (pass_mark between 1 and 100),
  instructor_name text not null
);

create table public.weeks (
  week_no smallint primary key check (week_no between 1 and 30),
  title text not null,
  summary text not null,
  units smallint[] not null default '{}',
  pages text,
  start_date date not null,
  end_date date not null,
  check (end_date >= start_date)
);

create table public.outcomes (
  code text primary key,                    -- G1, L1, R1, S1, W1 = number in the outcomes file
  skill text not null check (skill in ('grammar', 'listening', 'reading', 'speaking', 'writing')),
  can_do text not null
);

create table public.lessons (
  id bigint generated always as identity primary key,
  week_no smallint not null references public.weeks (week_no) on delete cascade,
  position smallint not null,
  title text not null,
  skill text not null check (skill in ('grammar', 'listening', 'reading', 'speaking', 'writing', 'revision')),
  pages text,
  pre_task text not null,
  task text not null,
  language_focus text not null,
  outcomes text[] not null default '{}',
  unique (week_no, position)
);

create table public.assessment_components (
  id text primary key,
  position smallint not null unique,
  parent_id text references public.assessment_components (id),
  title text not null,
  weight smallint not null check (weight > 0),
  covers text not null,
  details text not null
);

create table public.events (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('exam', 'makeup', 'holiday')),
  title text not null check (length(title) between 1 and 80),
  component_id text references public.assessment_components (id),
  start_date date not null,
  end_date date not null,
  check (end_date >= start_date)
);

-- Top-level weights must total 100, and parts must add up to their parent.
create function private.check_weights() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select sum(weight) from public.assessment_components where parent_id is null) <> 100 then
    raise exception 'Assessment weights must total 100';
  end if;
  if exists (
    select 1 from public.assessment_components p
    join public.assessment_components c on c.parent_id = p.id
    group by p.id, p.weight having sum(c.weight) <> p.weight
  ) then
    raise exception 'The parts of a component must add up to its weight';
  end if;
  return null;
end $$;

create constraint trigger weights_total_100
after insert or update or delete on public.assessment_components
deferrable initially deferred
for each row execute function private.check_weights();

-- Access rules ---------------------------------------------------------------
create function private.is_instructor() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'instructor')
$$;
revoke all on function private.is_instructor() from public;
grant execute on function private.is_instructor() to authenticated;

alter table public.profiles enable row level security;
alter table public.course_settings enable row level security;
alter table public.weeks enable row level security;
alter table public.outcomes enable row level security;
alter table public.lessons enable row level security;
alter table public.assessment_components enable row level security;
alter table public.events enable row level security;

revoke all on all tables in schema public from anon, authenticated;
grant select on public.profiles, public.course_settings, public.weeks, public.outcomes,
  public.lessons, public.assessment_components, public.events to authenticated;
grant update (start_date, end_date) on public.weeks to authenticated;
grant insert, delete on public.events to authenticated;
grant update (start_date, end_date) on public.events to authenticated;
grant all on all tables in schema public to service_role;

create policy "own profile, or all for the instructor" on public.profiles
  for select to authenticated using (id = (select auth.uid()) or (select private.is_instructor()));
create policy "signed-in users read" on public.course_settings for select to authenticated using (true);
create policy "signed-in users read" on public.weeks for select to authenticated using (true);
create policy "signed-in users read" on public.outcomes for select to authenticated using (true);
create policy "signed-in users read" on public.lessons for select to authenticated using (true);
create policy "signed-in users read" on public.assessment_components for select to authenticated using (true);
create policy "signed-in users read" on public.events for select to authenticated using (true);
create policy "instructor edits dates" on public.weeks for update to authenticated
  using ((select private.is_instructor())) with check ((select private.is_instructor()));
create policy "instructor edits dates" on public.events for update to authenticated
  using ((select private.is_instructor())) with check ((select private.is_instructor()));
create policy "instructor adds holidays" on public.events for insert to authenticated
  with check ((select private.is_instructor()) and kind = 'holiday');
create policy "instructor removes holidays" on public.events for delete to authenticated
  using ((select private.is_instructor()) and kind = 'holiday');

-- Saves every date in one step, so a mistake never leaves half the dates changed.
create function public.save_dates(p_weeks jsonb, p_events jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if not private.is_instructor() then
    raise exception 'Instructor only' using errcode = '42501';
  end if;
  update public.weeks w set start_date = x.start_date, end_date = x.end_date
    from jsonb_to_recordset(p_weeks) as x(week_no smallint, start_date date, end_date date)
    where w.week_no = x.week_no;
  update public.events e set start_date = x.start_date, end_date = x.end_date
    from jsonb_to_recordset(p_events) as x(id bigint, start_date date, end_date date)
    where e.id = x.id;
  if exists (
    select 1 from public.weeks a join public.weeks b on b.week_no > a.week_no and b.start_date <= a.end_date
  ) then
    raise exception 'Weeks overlap' using errcode = 'P0001';
  end if;
end $$;
revoke all on function public.save_dates(jsonb, jsonb) from public, anon;
grant execute on function public.save_dates(jsonb, jsonb) to authenticated;

-- Failed logins --------------------------------------------------------------
create table public.login_attempts (
  id bigint generated always as identity primary key,
  login_key text not null,
  ip text not null,
  attempted_at timestamptz not null default now()
);
create index on public.login_attempts (login_key, attempted_at);
alter table public.login_attempts enable row level security;
revoke all on public.login_attempts from anon, authenticated;
grant all on public.login_attempts to service_role;

-- Records an attempt and says if it may continue. In 15 minutes: 5 tries for one
-- account from one network, 30 for one account from everywhere. The higher second
-- limit stops a classmate from easily locking someone else out.
create function public.start_login_attempt(p_key text, p_ip text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_here int; v_all int;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_key, 0));
  delete from public.login_attempts where attempted_at < now() - interval '1 day';
  select count(*) filter (where ip = p_ip), count(*) into v_here, v_all
    from public.login_attempts
    where login_key = p_key and attempted_at > now() - interval '15 minutes';
  if v_here >= 5 or v_all >= 30 then return false; end if;
  insert into public.login_attempts (login_key, ip) values (p_key, p_ip);
  return true;
end $$;
revoke all on function public.start_login_attempt(text, text) from public, anon, authenticated;
grant execute on function public.start_login_attempt(text, text) to service_role;
