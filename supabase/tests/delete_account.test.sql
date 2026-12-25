begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.com'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.com');
insert into public.trackers (id, user_id, name) values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'Coffee'),
  ('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000000b', 'Mood');
insert into public.options (id, tracker_id, label, color) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '1 cup', '#a03a35');
insert into public.marks values
  ('10000000-0000-0000-0000-000000000001', '2026-03-05', '20000000-0000-0000-0000-000000000001', now());

set local role anon;
select throws_ok('select public.delete_account()', '42501', null, 'signed-out visitors cannot call it');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
select lives_ok('select public.delete_account()', 'A deletes their account');

reset role;
select is((select array_agg(email::text) from auth.users where email in ('a@example.com', 'b@example.com')), array['b@example.com'], 'only the account of A is gone');
select is((select count(*) from public.marks where tracker_id = '10000000-0000-0000-0000-000000000001'), 0::bigint, 'the marks of A are gone');
select is((select name from public.trackers where id = '10000000-0000-0000-0000-000000000002'), 'Mood', 'B keeps their trackers');

select * from finish();
rollback;
