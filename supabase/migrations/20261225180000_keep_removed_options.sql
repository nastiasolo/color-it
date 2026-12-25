-- A removed Option is always archived, never deleted. Another device may have used it offline,
-- and that Mark must still be accepted when it arrives. The app hides removed Options without Marks.
create or replace function public.save_tracker(
  p_id uuid,
  p_name text,
  p_options jsonb,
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

-- Readable through the API as a field of an Option.
create function public.used(public.options) returns boolean
language sql stable security invoker set search_path = '' as $$
  select exists (select 1 from public.marks m where m.option_id = $1.id);
$$;
revoke all on function public.used(public.options) from public, anon;
grant execute on function public.used(public.options) to authenticated;
