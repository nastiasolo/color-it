-- Saves a Tracker and its Legend together, so a failed save never leaves half a Legend.
-- Both functions run with the caller's rights, so the access rules on the tables still apply.

create function public.save_tracker(
  p_id uuid,
  p_name text,
  -- The Legend in order: [{ id, label, color }]
  p_options jsonb,
  -- Named explicitly, so an Option added on another device is not removed by an outdated form.
  p_removed uuid[] default '{}',
  p_create boolean default false
) returns void
language plpgsql security invoker set search_path = '' as $$
declare
  active_count integer;
begin
  perform 1 from public.trackers where id = p_id for update;
  if found then
    update public.trackers set name = btrim(p_name) where id = p_id;
  elsif p_create then
    insert into public.trackers (id, name, position)
    values (p_id, btrim(p_name), coalesce((select max(position) from public.trackers), 0) + 1);
  else
    raise exception 'Tracker not found' using errcode = 'no_data_found';
  end if;

  -- An unused Option is deleted. A used one is archived, so past Marks keep their colour.
  delete from public.options o
  where o.tracker_id = p_id and o.id = any (p_removed)
    and not exists (select 1 from public.marks m where m.option_id = o.id);
  update public.options set archived_at = now()
  where tracker_id = p_id and id = any (p_removed) and archived_at is null;

  insert into public.options as o (id, tracker_id, label, color, position)
  select (item ->> 'id')::uuid, p_id, btrim(item ->> 'label'), lower(item ->> 'color'), place
  from jsonb_array_elements(p_options) with ordinality as list (item, place)
  on conflict (id) do update
  set label = excluded.label, color = excluded.color, position = excluded.position, archived_at = null
  where o.tracker_id = p_id;

  select count(*) into active_count from public.options where tracker_id = p_id and archived_at is null;
  if active_count not between 1 and 12 then
    raise exception 'A Legend has 1 to 12 Options' using errcode = 'check_violation';
  end if;
end;
$$;

create function public.reorder_trackers(p_ids uuid[]) returns void
language sql security invoker set search_path = '' as $$
  update public.trackers t set position = list.place
  from unnest(p_ids) with ordinality as list (id, place)
  where t.id = list.id;
$$;

revoke all on function public.save_tracker(uuid, text, jsonb, uuid[], boolean) from public, anon;
revoke all on function public.reorder_trackers(uuid[]) from public, anon;
grant execute on function public.save_tracker(uuid, text, jsonb, uuid[], boolean) to authenticated;
grant execute on function public.reorder_trackers(uuid[]) to authenticated;
