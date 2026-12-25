begin;
create extension if not exists pgtap;
select plan(50);

-- Who may do what.
select ok(not has_table_privilege(r, 'private.' || t, 'select, insert, update, delete'), r || ' cannot use ' || t)
  from unnest(array['anon', 'authenticated']) r, unnest(array['subscribers', 'sent_jobs', 'no_email', 'email_asks', 'emails_sent']) t;
select ok(not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute') and has_function_privilege('service_role', p.oid, 'execute'), 'only the backend can call ' || p.proname)
  from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'newsletter\_%' order by p.proname;
select ok(not exists (select from pg_proc where proname like 'newsletter\_%' and prosecdef and not coalesce(proconfig @> array['search_path=""'], false)), 'no function can be fooled by another search path');

create function pg_temp.ask(p_name text, p_visitor text default 'v1', p_skill text default 'react', p_most int default 100) returns jsonb language sql as
  $$ select public.newsletter_ask(p_visitor, 'hash-' || p_name, p_name || '@example.com', array[p_skill], 'fresher', 'in', array['pune'], true, 'week', 'en', '1/en/week', 5, p_most) $$;
create function pg_temp.person(p_name text) returns uuid language sql as $$ select id from private.subscribers where email = p_name || '@example.com' $$;

-- Nothing is due before someone confirms.
select is(pg_temp.ask('a') ->> 'confirmed', 'false', 'a new person has not confirmed');
select is(public.newsletter_due(10), '[]', 'and gets nothing');
select is(public.newsletter_get(pg_temp.person('a')), null, 'and cannot be read yet');
select ok(not public.newsletter_change(pg_temp.person('a'), array['java'], null, 'jp', '{}', true, 'day'), 'or changed');
select ok(public.newsletter_confirm(pg_temp.person('a')), 'they confirm');
select is(pg_temp.ask('a', 'v2', 'java') ->> 'confirmed', 'true', 'asking again says they are known');
select is(public.newsletter_get(pg_temp.person('a')) -> 'skills', '["react"]', 'and changes nothing');

-- Each email goes out once.
select is(jsonb_array_length(public.newsletter_due(10)), 1, 'an email is due');
select is(public.newsletter_due(10), '[]', 'another run does not take it too');
select ok(public.newsletter_plan(pg_temp.person('a'), array['j1', 'j2'], 100), 'the jobs are noted before sending');
update private.subscribers set taken_at = now() - interval '16 minutes';
create temp table again as select public.newsletter_due(10) -> 0 as due;
select is((select due -> 'planned' from again), '["j1", "j2"]', 'after a failure the same jobs are tried again');
select public.newsletter_done(pg_temp.person('a'));
select is(public.newsletter_due(10), '[]', 'once sent, nothing is due');
select ok((select due_at between now() + interval '6 days' and now() + interval '7 days' from private.subscribers), 'until next week');
select ok(public.newsletter_change(pg_temp.person('a'), array['java'], null, 'jp', '{}', true, 'day'), 'they change to every day');
select ok((select due_at <= now() + interval '1 day' from private.subscribers), 'so the next one comes sooner');
update private.subscribers set due_at = now() - interval '1 minute';
select is(public.newsletter_due(10) -> 0 -> 'sent', '["j1", "j2"]', 'jobs sent before are known');
select public.newsletter_plan(pg_temp.person('a'), array['j3'], 100);
update private.subscribers set planned_at = now() - interval '21 hours', taken_at = now() - interval '21 hours';
select is(public.newsletter_due(10), '[]', 'an email that failed for 20 hours is dropped, because it could go out twice');

-- The day's limit.
select is(pg_temp.ask('b', 'v3', 'react', 4), '{"refused": "busy"}', 'the day''s emails are used up');
update private.subscribers set due_at = now(), taken_at = null;
select jsonb_array_length(public.newsletter_due(10));
select ok(not public.newsletter_plan(pg_temp.person('a'), array['j4'], 4), 'the limit holds for job emails');
select is(jsonb_array_length(public.newsletter_due(10)), 1, 'which stay due');

-- Leaving.
select public.newsletter_leave(pg_temp.person('a'));
select is((select count(*)::int from private.subscribers), 0, 'leaving deletes the row');
select is((select count(*)::int from private.sent_jobs), 0, 'and the jobs they got');
select results_eq('select address, why from private.no_email', $$ values ('hash-a', 'left') $$, 'a keyed hash is all that stays');
select is(pg_temp.ask('a', 'v4') ->> 'confirmed', 'false', 'they may come back');
select public.newsletter_confirm(pg_temp.person('a'));
select public.newsletter_block('A@example.com', 'hash-a', 'complained');
select is((select count(*)::int from private.subscribers), 0, 'a complaint deletes the row');
select is(pg_temp.ask('a', 'v5'), null, 'and no email goes there again');

-- Nobody can be flooded.
select pg_temp.ask('c', 'v6'), pg_temp.ask('c', 'v7'), pg_temp.ask('c', 'v8');
select is(pg_temp.ask('c', 'v9'), null, 'three questions a day for one address');
select pg_temp.ask('d' || n, 'v10') from generate_series(1, 5) n;
select is(pg_temp.ask('e', 'v10'), '{"refused": "visitor"}', 'five a day from one visitor');

-- Unconfirmed addresses go after a week.
create temp table late as select pg_temp.person('c') as id;
update private.subscribers set agreed_at = now() - interval '8 days';
select ok(not public.newsletter_confirm((select id from late)), 'a late confirmation is refused');
select public.newsletter_due(10);
select is((select count(*)::int from private.subscribers), 0, 'and the address is deleted');

select * from finish();
rollback;
