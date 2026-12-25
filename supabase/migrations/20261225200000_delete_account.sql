-- Deletes the caller's account. Trackers, Options and Marks go with it through their foreign keys.
-- Runs with the owner's rights because people cannot touch auth.users themselves, so it takes no
-- arguments: the only account it can ever delete is the caller's own.
create function public.delete_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = 'insufficient_privilege';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;
