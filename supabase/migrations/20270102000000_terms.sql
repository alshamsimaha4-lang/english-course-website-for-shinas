-- Glossary words with the definitions the instructor approved.
create table public.terms (
  id bigint generated always as identity primary key,
  unit smallint not null check (unit between 1 and 20),
  word text not null check (length(word) between 1 and 60),
  kind text not null check (kind in ('noun', 'verb', 'adjective')),
  definition text not null check (length(definition) between 1 and 200),
  unique (unit, word)
);
alter table public.terms enable row level security;
revoke all on public.terms from anon, authenticated;
grant select on public.terms to authenticated;
grant all on public.terms to service_role;
create policy "signed-in users read" on public.terms for select to authenticated using (true);
