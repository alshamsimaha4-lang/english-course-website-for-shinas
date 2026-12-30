-- Writing tutor: settings, the marking rubric and students' texts.
create table public.tutor_settings (
  id smallint primary key default 1 check (id = 1),
  enabled boolean not null default true,
  daily_limit smallint not null default 10 check (daily_limit between 1 and 30)
);
insert into public.tutor_settings default values;

create table public.writing_rubric (
  mark smallint primary key check (mark between 1 and 5),
  name text not null,
  description text not null
);

create table public.submissions (
  id bigint generated always as identity primary key,
  student_id uuid not null references public.profiles (id) on delete cascade,
  task text not null check (task in ('sentences', 'safety', 'person', 'routine')),
  body text not null check (length(body) <= 2000),
  feedback jsonb not null,
  created_at timestamptz not null default now()
);
create index on public.submissions (student_id, created_at desc);
create index on public.submissions (created_at desc);

alter table public.tutor_settings enable row level security;
alter table public.writing_rubric enable row level security;
alter table public.submissions enable row level security;
revoke all on public.tutor_settings, public.writing_rubric, public.submissions from anon, authenticated;
grant select on public.tutor_settings, public.writing_rubric, public.submissions to authenticated;
grant update (enabled, daily_limit) on public.tutor_settings to authenticated;
grant all on public.tutor_settings, public.writing_rubric, public.submissions to service_role;

create policy "signed-in users read" on public.tutor_settings for select to authenticated using (true);
create policy "instructor changes settings" on public.tutor_settings for update to authenticated
  using ((select private.is_instructor())) with check ((select private.is_instructor()));
create policy "signed-in users read" on public.writing_rubric for select to authenticated using (true);
create policy "own texts, or all for the instructor" on public.submissions for select to authenticated
  using (student_id = (select auth.uid()) or (select private.is_instructor()));

-- Saves the text with its feedback. The lock stops quick clicks from passing the daily limit.
create function public.save_writing(p_student uuid, p_task text, p_body text, p_feedback jsonb)
returns table (id bigint, created_at timestamptz)
language plpgsql security definer set search_path = '' as $$
declare v public.tutor_settings; v_used int;
begin
  perform pg_advisory_xact_lock(hashtextextended('tutor:' || p_student::text, 0));
  select * into v from public.tutor_settings;
  select count(*) into v_used from public.submissions s
    where s.student_id = p_student
      and (s.created_at at time zone 'Asia/Muscat')::date = (now() at time zone 'Asia/Muscat')::date;
  if not v.enabled or v_used >= v.daily_limit then return; end if;
  return query insert into public.submissions as s (student_id, task, body, feedback)
    values (p_student, p_task, p_body, p_feedback) returning s.id, s.created_at;
end $$;
revoke all on function public.save_writing(uuid, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.save_writing(uuid, text, text, jsonb) to service_role;
