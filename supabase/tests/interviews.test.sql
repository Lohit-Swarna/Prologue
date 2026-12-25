begin;
create extension if not exists pgtap;
select plan(38);

-- Who may do what.
select ok(not has_schema_privilege(r, 'private', 'usage'), r || ' cannot enter the private schema') from unnest(array['anon', 'authenticated']) r;
select ok(not has_table_privilege(r, 'private.' || t, 'select, insert, update, delete'), r || ' cannot use ' || t)
  from unnest(array['anon', 'authenticated']) r, unnest(array['interviews', 'spending']) t;
select ok(not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute') and has_function_privilege('service_role', p.oid, 'execute'), 'only the backend can call ' || p.proname)
  from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'interview\_%' order by p.proname;
select ok(relrowsecurity, relname || ' has row level security') from pg_class where relnamespace = 'private'::regnamespace and relkind = 'r' order by relname;
select ok(not exists (select from pg_proc where proname like 'interview\_%' and prosecdef and not coalesce(proconfig @> array['search_path=""'], false)), 'no function can be fooled by another search path');

set local role service_role;
create function pg_temp.start(id int, visitor text) returns text language sql as $$
  select public.interview_begin(('00000000-0000-0000-0000-' || lpad(id::text, 12, '0'))::uuid, visitor, 60, 2, 1000, 100) $$;
create function pg_temp.ask(id int, step text, micros bigint) returns text language sql as $$
  select public.interview_reserve(('00000000-0000-0000-0000-' || lpad(id::text, 12, '0'))::uuid, step, 2, micros, 1000) $$;

-- Limits for each visitor.
select is(pg_temp.start(1, 'visitor-aaaaaaaaa'), null, 'a first interview starts');
select is(pg_temp.start(1, 'visitor-aaaaaaaaa'), 'used', 'a puzzle works once');
select is(pg_temp.start(2, 'visitor-aaaaaaaaa'), null, 'a second interview starts');
select is(pg_temp.start(3, 'visitor-aaaaaaaaa'), 'visitor', 'a third is refused');
select is(public.interview_room('visitor-aaaaaaaaa', 2, 1000, 100), 'visitor', 'and is refused before the puzzle too');
select is(pg_temp.start(4, 'visitor-bbbbbbbbb'), null, 'someone else can start');

-- Limits for each interview.
select is(pg_temp.ask(1, 'phrase', 10), null, 'a first request passes');
select is(pg_temp.ask(1, 'phrase', 10), null, 'a second request passes');
select is(pg_temp.ask(1, 'phrase', 10), 'turns', 'a third is refused');
select is(pg_temp.ask(1, 'judge', 10), null, 'judging is counted apart');
select is(pg_temp.ask(1, 'write', 0), null, 'so is writing speech down');
select is(pg_temp.ask(99, 'judge', 10), 'ended', 'an unknown interview is refused');
select throws_ok($$ select pg_temp.ask(1, 'chat', 10) $$, 'unknown step or amount');
select throws_ok($$ select pg_temp.ask(2, 'judge', -10) $$, 'unknown step or amount');

-- The daily spending limit of 1000. So far 30 are set aside.
select public.interview_spent(30, 20);
select is(pg_temp.ask(2, 'judge', 981), 'busy', 'one too many is refused');
select is(pg_temp.ask(2, 'judge', 980), null, 'the limit can be reached exactly');
select is(pg_temp.ask(4, 'judge', 1), 'busy', 'then nothing more is spent');
select is(public.interview_room('visitor-ccccccccc', 2, 1000, 100), 'busy', 'and nobody new starts');
select is(pg_temp.start(5, 'visitor-ccccccccc'), 'busy', 'not even past the first check');
select public.interview_spent(980, 100);
select is(public.interview_room('visitor-ccccccccc', 2, 1000, 100), null, 'money not used can be used again');

select * from finish();
rollback;
