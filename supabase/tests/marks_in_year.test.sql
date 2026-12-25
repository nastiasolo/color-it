begin;
create extension if not exists pgtap with schema extensions;
select plan(4);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.com'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.com');
insert into public.trackers (id, user_id, name) values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'Coffee');
insert into public.options (id, tracker_id, label, color) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '1 cup', '#a03a35');
insert into public.marks values
  ('10000000-0000-0000-0000-000000000001', '2024-12-31', '20000000-0000-0000-0000-000000000001', now()),
  ('10000000-0000-0000-0000-000000000001', '2025-01-01', '20000000-0000-0000-0000-000000000001', now()),
  ('10000000-0000-0000-0000-000000000001', '2025-06-01', null, now()),
  ('10000000-0000-0000-0000-000000000001', '2025-12-31', '20000000-0000-0000-0000-000000000001', now());

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
select is((select marks from public.marks_in_year(2025)),
  '{"2025-01-01":"20000000-0000-0000-0000-000000000001","2025-12-31":"20000000-0000-0000-0000-000000000001"}'::jsonb,
  'returns the whole year without cleared days or other years');
select is((select count(*) from public.marks_in_year(2023)), 0::bigint, 'an empty year returns nothing');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
select is((select count(*) from public.marks_in_year(2025)), 0::bigint, 'B gets none of the marks of A');

set local role anon;
select throws_ok('select * from public.marks_in_year(2025)', '42501', null, 'signed-out visitors cannot call it');

select * from finish();
rollback;
