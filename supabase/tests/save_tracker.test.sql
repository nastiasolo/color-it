begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.com'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.com');

create function pg_temp.act_as(who text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', who, 'role', 'authenticated')::text, true);
$$;
create function pg_temp.legend(size int) returns jsonb language sql as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', gen_random_uuid(), 'label', 'x', 'color', '#000000')), '[]') from generate_series(1, size);
$$;

set local role authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');

select lives_ok($$select public.save_tracker('10000000-0000-0000-0000-000000000001', ' Кофе ', '[
  {"id":"20000000-0000-0000-0000-000000000001","label":"1 cup","color":"#A03A35"},
  {"id":"20000000-0000-0000-0000-000000000002","label":"2 cups","color":"#74402f"},
  {"id":"20000000-0000-0000-0000-000000000003","label":"3 cups","color":"#4a2a25"}]', p_create => true)$$, 'creates a tracker with its legend');
select is((select name from public.trackers), 'Кофе', 'spaces around the name are dropped');
select is((select string_agg(label, ',' order by position) from public.options), '1 cup,2 cups,3 cups', 'the legend keeps its order');

insert into public.marks values ('10000000-0000-0000-0000-000000000001', '2026-03-05', '20000000-0000-0000-0000-000000000001', now());

select public.save_tracker('10000000-0000-0000-0000-000000000001', 'Coffee', '[
  {"id":"20000000-0000-0000-0000-000000000003","label":"Lots","color":"#000000"}]',
  array['20000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000002']::uuid[]);
select is((select label from public.options where archived_at is null), 'Lots', 'an option is renamed');
select ok((select archived_at is not null from public.options where id = '20000000-0000-0000-0000-000000000001'), 'a used option is archived');
select is((select array_agg(o.used order by o.id) from public.options o where o.archived_at is not null), array[true, false], 'a removed option knows whether any day uses it');
select lives_ok($$insert into public.marks values ('10000000-0000-0000-0000-000000000001', '2026-03-06', '20000000-0000-0000-0000-000000000002', now())$$, 'a day coloured offline with a removed option is accepted');
select ok((select o.used from public.options o where o.id = '20000000-0000-0000-0000-000000000002'), 'that option then counts as used');
select is((select option_id from public.marks where day = '2026-03-05'), '20000000-0000-0000-0000-000000000001'::uuid, 'the mark keeps its archived option');

select public.save_tracker('10000000-0000-0000-0000-000000000001', 'Coffee', '[
  {"id":"20000000-0000-0000-0000-000000000001","label":"1 cup","color":"#a03a35"}]');
select is((select count(*) from public.options where archived_at is null), 2::bigint, 'an archived option is restored, and unmentioned ones stay');

select throws_ok($$select public.save_tracker(gen_random_uuid(), 'x', pg_temp.legend(0), p_create => true)$$, '23514', null, 'an empty legend is refused');
select throws_ok($$select public.save_tracker(gen_random_uuid(), 'x', pg_temp.legend(13), p_create => true)$$, '23514', null, '13 options are refused');
select lives_ok($$select public.save_tracker('10000000-0000-0000-0000-000000000002', 'Full', pg_temp.legend(12), p_create => true)$$, '12 options are accepted');
select throws_ok($$select public.save_tracker(gen_random_uuid(), 'Gone', pg_temp.legend(1))$$, 'P0002', null, 'editing a deleted tracker does not bring it back');

select is((select string_agg(name, ',' order by position) from public.trackers), 'Coffee,Full', 'a new tracker goes last');
select public.reorder_trackers(array['10000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001']::uuid[]);
select is((select string_agg(name, ',' order by position) from public.trackers), 'Full,Coffee', 'trackers are reordered');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select throws_ok($$select public.save_tracker('10000000-0000-0000-0000-000000000001', 'stolen', pg_temp.legend(1))$$, 'P0002', null, 'B cannot edit a tracker of A');
select throws_ok($$select public.save_tracker('10000000-0000-0000-0000-000000000001', 'stolen', pg_temp.legend(1), p_create => true)$$, '23505', null, 'B cannot take over the id of a tracker of A');

set local role anon;
select throws_ok($$select public.reorder_trackers('{}')$$, '42501', null, 'signed-out visitors cannot call the functions');

select * from finish();
rollback;
