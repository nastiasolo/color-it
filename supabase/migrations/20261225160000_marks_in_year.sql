-- One row per Tracker, because the API returns at most 1000 rows and three full years of Marks exceed that.
-- Runs with the caller's rights, so people only get their own Marks. Cleared days are left out.
create function public.marks_in_year(p_year integer)
returns table (tracker_id uuid, marks jsonb)
language sql stable security invoker set search_path = '' as $$
  select m.tracker_id, jsonb_object_agg(m.day, m.option_id)
  from public.marks m
  where m.day >= make_date(p_year, 1, 1) and m.day < make_date(p_year + 1, 1, 1) and m.option_id is not null
  group by m.tracker_id;
$$;

revoke all on function public.marks_in_year(integer) from public, anon;
grant execute on function public.marks_in_year(integer) to authenticated;
