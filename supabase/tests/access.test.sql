begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.com'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.com');

create function pg_temp.act_as(who text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', who, 'role', 'authenticated')::text, true);
$$;

-- Person A creates a tracker.
set local role authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select lives_ok($$insert into public.trackers (id, name) values ('10000000-0000-0000-0000-000000000001', 'Кофе')$$, 'A creates a tracker');
select lives_ok($$insert into public.options (id, tracker_id, label, color) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '1 cup', '#a03a35'),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', '2 cups', '#74402f')$$, 'A creates options');
select lives_ok($$insert into public.marks values ('10000000-0000-0000-0000-000000000001', '2026-03-05', '20000000-0000-0000-0000-000000000001', '2026-03-05 12:00Z')$$, 'A marks a day');
select throws_ok($$insert into public.trackers (user_id, name) values ('00000000-0000-0000-0000-00000000000b', 'x')$$, '42501', null, 'A cannot create a tracker for B');
select throws_ok($$update public.trackers set user_id = '00000000-0000-0000-0000-00000000000b'$$, '42501', null, 'A cannot give a tracker to B');

-- Person B reaches none of it.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select is((select count(*) from public.trackers), 0::bigint, 'B sees no trackers');
select is((select count(*) from public.options), 0::bigint, 'B sees no options');
select is((select count(*) from public.marks), 0::bigint, 'B sees no marks');
select throws_ok($$insert into public.options (tracker_id, label, color) values ('10000000-0000-0000-0000-000000000001', 'x', '#000000')$$, '42501', null, 'B cannot add an option');
select throws_ok($$insert into public.marks values ('10000000-0000-0000-0000-000000000001', '2026-03-06', null, now())$$, '42501', null, 'B cannot mark a day');
update public.trackers set name = 'stolen';
delete from public.marks;
delete from public.trackers;

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select is((select name from public.trackers), 'Кофе', 'B changed and deleted nothing in trackers');
select is((select count(*) from public.marks), 1::bigint, 'B deleted no marks');

-- The latest tap wins.
insert into public.marks values ('10000000-0000-0000-0000-000000000001', '2026-03-05', '20000000-0000-0000-0000-000000000002', '2026-03-05 11:00Z')
  on conflict (tracker_id, day) do update set option_id = excluded.option_id, tapped_at = excluded.tapped_at;
select is((select option_id from public.marks), '20000000-0000-0000-0000-000000000001'::uuid, 'an older tap that syncs late is ignored');
insert into public.marks values ('10000000-0000-0000-0000-000000000001', '2026-03-05', null, '2026-03-05 13:00Z')
  on conflict (tracker_id, day) do update set option_id = excluded.option_id, tapped_at = excluded.tapped_at;
select is((select option_id from public.marks), null, 'a later tap clears the day');
insert into public.marks values ('10000000-0000-0000-0000-000000000001', '2026-03-05', '20000000-0000-0000-0000-000000000002', '2026-03-05 12:30Z')
  on conflict (tracker_id, day) do update set option_id = excluded.option_id, tapped_at = excluded.tapped_at;
select is((select option_id from public.marks), null, 'an older mark cannot undo a clear');
insert into public.marks values ('10000000-0000-0000-0000-000000000001', '2026-03-07', '20000000-0000-0000-0000-000000000001', now() + interval '1 year');
select ok((select tapped_at <= now() from public.marks where day = '2026-03-07'), 'a clock that runs ahead is capped');

-- Rules on the data itself.
select throws_ok($$insert into public.marks values ('10000000-0000-0000-0000-000000000001', current_date + 3, '20000000-0000-0000-0000-000000000001', now())$$, '23514', null, 'a future day cannot be marked');
select throws_ok($$insert into public.options (tracker_id, label, color) values ('10000000-0000-0000-0000-000000000001', 'x', 'red')$$, '23514', null, 'a colour must be a hex value');
insert into public.trackers (id, name) values ('10000000-0000-0000-0000-000000000002', 'Other');
select throws_ok($$insert into public.marks values ('10000000-0000-0000-0000-000000000002', '2026-03-05', '20000000-0000-0000-0000-000000000001', now())$$, '23503', null, 'a mark cannot use an option of another tracker');
select throws_ok($$delete from public.options where id = '20000000-0000-0000-0000-000000000001'$$, '23503', null, 'an option in use cannot be deleted');
select lives_ok($$delete from public.options where id = '20000000-0000-0000-0000-000000000002'$$, 'an unused option can be deleted');
select lives_ok($$delete from public.trackers where id = '10000000-0000-0000-0000-000000000001'$$, 'a tracker is deleted with its marks');

-- Signed-out visitors have no access at all.
set local role anon;
select throws_ok('select * from public.trackers', '42501', null, 'signed-out visitors cannot read trackers');

-- Deleting an account removes its data.
reset role;
delete from auth.users where id = '00000000-0000-0000-0000-00000000000a';
select is((select count(*) from public.trackers where user_id = '00000000-0000-0000-0000-00000000000a'), 0::bigint, 'deleting an account deletes its trackers');

select * from finish();
rollback;
