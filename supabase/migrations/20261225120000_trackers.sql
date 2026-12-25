-- Trackers, their Legends and Marks. Terms are defined in CONTEXT.md.

create table public.trackers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (name = btrim(name) and char_length(name) between 1 and 80),
  position double precision not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now()
);
create index trackers_user_id_idx on public.trackers (user_id);

create table public.options (
  id uuid primary key default gen_random_uuid(),
  tracker_id uuid not null references public.trackers (id) on delete cascade,
  label text not null check (label = btrim(label) and char_length(label) between 1 and 60),
  color text not null check (color ~ '^#[0-9a-f]{6}$'),
  position double precision not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  unique (id, tracker_id)
);
create index options_tracker_id_idx on public.options (tracker_id);

create table public.marks (
  tracker_id uuid not null references public.trackers (id) on delete cascade,
  day date not null,
  -- Null means the day was cleared. The row stays so an older offline Mark cannot bring it back.
  option_id uuid,
  tapped_at timestamptz not null,
  primary key (tracker_id, day),
  -- The Option must belong to the same Tracker, and cannot be deleted while a Mark uses it.
  foreign key (option_id, tracker_id) references public.options (id, tracker_id)
);
create index marks_option_id_idx on public.marks (option_id);

-- See docs/adr/0001-latest-tap-wins.md
create function public.keep_latest_tap() returns trigger
language plpgsql set search_path = '' as $$
begin
  -- A clock that runs ahead must not win over every later tap.
  new.tapped_at := least(new.tapped_at, now());

  -- UTC+14 is the earliest time zone, so this is the latest date that is "today" anywhere.
  if new.option_id is not null and new.day > (now() at time zone 'UTC' + interval '14 hours')::date then
    raise exception 'A future day cannot be marked' using errcode = 'check_violation';
  end if;

  if tg_op = 'UPDATE' and new.tapped_at < old.tapped_at then
    return null;
  end if;
  return new;
end;
$$;

create trigger keep_latest_tap before insert or update on public.marks
for each row execute function public.keep_latest_tap();

-- Access: signed-in people reach their own rows only.
alter table public.trackers enable row level security;
alter table public.options enable row level security;
alter table public.marks enable row level security;

revoke all on public.trackers, public.options, public.marks from anon, authenticated;
grant select, insert, update, delete on public.trackers, public.options, public.marks to authenticated;
revoke all on function public.keep_latest_tap() from public, anon, authenticated;

create policy "Own trackers" on public.trackers for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy "Options of own trackers" on public.options for all to authenticated
using (tracker_id in (select id from public.trackers where user_id = (select auth.uid())))
with check (tracker_id in (select id from public.trackers where user_id = (select auth.uid())));

create policy "Marks of own trackers" on public.marks for all to authenticated
using (tracker_id in (select id from public.trackers where user_id = (select auth.uid())))
with check (tracker_id in (select id from public.trackers where user_id = (select auth.uid())));
