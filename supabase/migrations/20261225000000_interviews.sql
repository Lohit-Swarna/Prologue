-- Counts AI interviews and what they cost. It never holds an answer, a CV or an address.
-- Only the backend function can use it, through the functions below, with the secret key.

create schema if not exists private;
revoke all on schema private from public;

create table private.interviews (
  id uuid primary key,
  -- A keyed hash of the address and the day. It cannot be turned back, and changes every day.
  visitor text not null check (length(visitor) between 16 and 64),
  started_at timestamptz not null default now(),
  ends_at timestamptz not null,
  phrased int not null default 0,
  judged int not null default 0,
  written int not null default 0
);
create index interviews_visitor on private.interviews (visitor, started_at);

create table private.spending (
  day date primary key,
  -- Millionths of a US dollar. It includes money set aside for requests still under way.
  micros bigint not null default 0 check (micros >= 0)
);

alter table private.interviews enable row level security;
alter table private.spending enable row level security;
revoke all on all tables in schema private from public;

create function private.today() returns date language sql stable set search_path = '' as $$ select (now() at time zone 'utc')::date $$;

-- Whether a new interview could start now: 'visitor' or 'busy' when not, null when it could.
create function public.interview_room(p_visitor text, p_per_visitor int, p_day_limit bigint, p_one_costs bigint) returns text
language sql stable security definer set search_path = '' as $$
  select case
    when (select count(*) from private.interviews where visitor = p_visitor and started_at > now() - interval '24 hours') >= p_per_visitor then 'visitor'
    when coalesce((select micros from private.spending where day = private.today()), 0) + p_one_costs > p_day_limit then 'busy'
  end
$$;

create function public.interview_begin(p_id uuid, p_visitor text, p_seconds int, p_per_visitor int, p_day_limit bigint, p_one_costs bigint) returns text
language plpgsql security definer set search_path = '' as $$
declare refused text;
begin
  -- One at a time for each visitor, so that many requests at once cannot pass the limit.
  perform pg_advisory_xact_lock(hashtextextended(p_visitor, 0));
  delete from private.interviews where ends_at < now() - interval '1 day';
  delete from private.spending where day < private.today() - 90;
  refused := public.interview_room(p_visitor, p_per_visitor, p_day_limit, p_one_costs);
  if refused is not null then return refused; end if;
  insert into private.interviews (id, visitor, ends_at) values (p_id, p_visitor, now() + make_interval(secs => p_seconds)) on conflict do nothing;
  return case when found then null else 'used' end;
end $$;

-- Sets money aside before a request to the language model. The row lock on the day makes the limit exact.
create function public.interview_reserve(p_id uuid, p_step text, p_most int, p_micros bigint, p_day_limit bigint) returns text
language plpgsql security definer set search_path = '' as $$
declare turn private.interviews;
begin
  if p_step not in ('phrase', 'judge', 'write') or p_micros < 0 then raise exception 'unknown step or amount'; end if;
  select * into turn from private.interviews where id = p_id and ends_at > now() for update;
  if not found then return 'ended'; end if;
  if (case p_step when 'phrase' then turn.phrased when 'judge' then turn.judged else turn.written end) >= p_most then return 'turns'; end if;
  insert into private.spending (day) values (private.today()) on conflict do nothing;
  update private.spending set micros = micros + p_micros where day = private.today() and micros + p_micros <= p_day_limit;
  if not found then return 'busy'; end if;
  update private.interviews set phrased = phrased + (p_step = 'phrase')::int, judged = judged + (p_step = 'judge')::int, written = written + (p_step = 'write')::int where id = p_id;
  return null;
end $$;

-- Replaces money set aside by the real cost. Just after midnight the change goes to the new day, which is
-- harmless: the old day keeps the larger amount, and the new one never goes below zero.
create function public.interview_spent(p_reserved bigint, p_micros bigint) returns void
language sql security definer set search_path = '' as $$
  insert into private.spending (day, micros) values (private.today(), greatest(0, p_micros))
  on conflict (day) do update set micros = greatest(0, private.spending.micros - p_reserved + p_micros)
$$;

do $$
declare f text;
begin
  foreach f in array array['interview_room(text,int,bigint,bigint)', 'interview_begin(uuid,text,int,int,bigint,bigint)', 'interview_reserve(uuid,text,int,bigint,bigint)', 'interview_spent(bigint,bigint)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;
revoke all on function private.today() from public;
