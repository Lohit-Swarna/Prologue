-- People who asked for jobs by email. Only the backend function can reach this, with the secret key.
-- It holds an address, what they chose, their consent and which jobs they got. Never a CV, an answer or a report.

create table private.subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and length(email) <= 200),
  -- A keyed hash of the address. It is what stays, by itself, when someone leaves.
  address text not null,
  skills text[] not null check (cardinality(skills) between 1 and 20),
  stage text,
  home text not null,
  cities text[] not null,
  remote boolean not null,
  every text not null check (every in ('week', 'day')),
  language text not null,
  -- Which words they agreed to: version, language and how often. The words are in the site's translations.
  wording text not null,
  agreed_at timestamptz not null default now(),
  confirmed_at timestamptz,
  due_at timestamptz,
  -- Set while an email is being sent. A plan is made before sending, so that a second try sends the same email.
  taken_at timestamptz,
  planned text[],
  planned_at timestamptz
);
create index subscribers_due on private.subscribers (due_at) where confirmed_at is not null;

create table private.sent_jobs (
  subscriber uuid not null references private.subscribers on delete cascade,
  job text not null,
  sent_at timestamptz not null default now(),
  primary key (subscriber, job)
);
create table private.no_email (
  address text primary key,
  why text not null check (why in ('left', 'bounced', 'complained')),
  since timestamptz not null default now()
);
-- Keyed hashes, kept for a day, so that nobody can have one address flooded.
create table private.email_asks (visitor text not null, address text not null, asked_at timestamptz not null default now());
create index email_asks_visitor on private.email_asks (visitor);
create index email_asks_address on private.email_asks (address);
create table private.emails_sent (day date primary key, count int not null default 0);

alter table private.subscribers enable row level security;
alter table private.sent_jobs enable row level security;
alter table private.no_email enable row level security;
alter table private.email_asks enable row level security;
alter table private.emails_sent enable row level security;
revoke all on all tables in schema private from public;

-- Counts one email, unless the day's are used up.
create function private.count_email(p_most int) returns boolean language plpgsql set search_path = '' as $$
begin
  insert into private.emails_sent (day) values (private.today()) on conflict do nothing;
  update private.emails_sent set count = count + 1 where day = private.today() and count < p_most;
  return found;
end $$;

create function public.newsletter_ask(p_visitor text, p_address text, p_email text, p_skills text[], p_stage text, p_home text, p_cities text[], p_remote boolean, p_every text, p_language text, p_wording text, p_per_visitor int, p_most int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare someone private.subscribers;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_visitor, 1));
  perform pg_advisory_xact_lock(hashtextextended(p_address, 2));
  delete from private.subscribers where confirmed_at is null and agreed_at < now() - interval '7 days';
  delete from private.email_asks where asked_at < now() - interval '1 day';
  delete from private.emails_sent where day < private.today() - 90;
  if (select count(*) from private.email_asks where visitor = p_visitor) >= p_per_visitor then return '{"refused": "visitor"}'; end if;
  insert into private.email_asks (visitor, address) values (p_visitor, p_address);
  if (select count(*) from private.email_asks where address = p_address) > 3 then return null; end if;
  if exists (select from private.no_email where address = p_address and why <> 'left') then return null; end if;
  if not private.count_email(p_most) then return '{"refused": "busy"}'; end if;
  -- Someone who already gets emails is not changed here, because anybody could have typed their address.
  insert into private.subscribers (email, address, skills, stage, home, cities, remote, every, language, wording)
    values (p_email, p_address, p_skills, p_stage, p_home, p_cities, p_remote, p_every, p_language, p_wording)
    on conflict (email) do update set skills = p_skills, stage = p_stage, home = p_home, cities = p_cities, remote = p_remote, every = p_every, language = p_language, wording = p_wording, agreed_at = now()
    where private.subscribers.confirmed_at is null;
  select * into someone from private.subscribers where email = p_email;
  return jsonb_build_object('id', someone.id, 'confirmed', someone.confirmed_at is not null);
end $$;

create function public.newsletter_confirm(p_id uuid) returns boolean language plpgsql security definer set search_path = '' as $$
declare someone private.subscribers;
begin
  update private.subscribers set confirmed_at = coalesce(confirmed_at, now()), due_at = coalesce(due_at, now())
    where id = p_id and (confirmed_at is not null or agreed_at > now() - interval '7 days') returning * into someone;
  if not found then return false; end if;
  delete from private.no_email where address = someone.address and why = 'left';
  return true;
end $$;

create function public.newsletter_get(p_id uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', id, 'email', email, 'skills', skills, 'stage', stage, 'home', home, 'cities', cities, 'remote', remote, 'every', every, 'language', language)
  from private.subscribers where id = p_id and confirmed_at is not null
$$;

create function public.newsletter_change(p_id uuid, p_skills text[], p_stage text, p_home text, p_cities text[], p_remote boolean, p_every text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update private.subscribers set skills = p_skills, stage = p_stage, home = p_home, cities = p_cities, remote = p_remote,
    due_at = case when every = p_every then due_at when p_every = 'day' then least(due_at, now() + interval '1 day') else now() + interval '7 days' end, every = p_every
    where id = p_id and confirmed_at is not null;
  return found;
end $$;

create function public.newsletter_leave(p_id uuid) returns void language sql security definer set search_path = '' as $$
  with gone as (delete from private.subscribers where id = p_id returning address)
  insert into private.no_email (address, why) select address, 'left' from gone on conflict do nothing
$$;

create function public.newsletter_block(p_email text, p_address text, p_why text) returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into private.no_email (address, why) values (p_address, p_why) on conflict (address) do update set why = p_why, since = now();
  delete from private.subscribers where email = lower(p_email);
end $$;

create function public.newsletter_due(p_most int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare result jsonb;
begin
  delete from private.subscribers where confirmed_at is null and agreed_at < now() - interval '7 days';
  delete from private.email_asks where asked_at < now() - interval '1 day';
  delete from private.sent_jobs where sent_at < now() - interval '90 days';
  -- The mail service remembers an email for 24 hours. After 20, a second try could send it twice, so it is dropped.
  update private.subscribers set planned = null, planned_at = null, taken_at = null, due_at = now() + (case every when 'day' then interval '1 day' else interval '7 days' end)
    where planned_at < now() - interval '20 hours';
  with taken as (
    update private.subscribers set taken_at = now() where id in (
      select id from private.subscribers where confirmed_at is not null and due_at <= now() and (taken_at is null or taken_at < now() - interval '15 minutes')
      order by due_at limit p_most for update skip locked) returning *)
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'email', email, 'skills', skills, 'stage', stage, 'home', home, 'cities', cities, 'remote', remote, 'every', every, 'language', language,
    'due', to_char(due_at at time zone 'utc', 'YYYYMMDDHH24MISS'), 'planned', planned, 'sent', (select coalesce(jsonb_agg(job), '[]') from private.sent_jobs where subscriber = taken.id))), '[]') into result from taken;
  return result;
end $$;

create function public.newsletter_plan(p_id uuid, p_jobs text[], p_most int) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not private.count_email(p_most) then
    update private.subscribers set taken_at = null where taken_at is not null and planned is null;
    return false;
  end if;
  update private.subscribers set planned = p_jobs, planned_at = now() where id = p_id;
  if not found then return false; end if;
  insert into private.sent_jobs (subscriber, job) select p_id, unnest(p_jobs) on conflict do nothing;
  return true;
end $$;

create function public.newsletter_done(p_id uuid) returns void language sql security definer set search_path = '' as $$
  update private.subscribers set planned = null, planned_at = null, taken_at = null, due_at = now() + (case every when 'day' then interval '1 day' else interval '7 days' end) - interval '30 minutes' where id = p_id
$$;

do $$
declare f regprocedure;
begin
  for f in select oid from pg_proc where pronamespace = 'public'::regnamespace and proname like 'newsletter\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;
revoke all on function private.count_email(int) from public;
