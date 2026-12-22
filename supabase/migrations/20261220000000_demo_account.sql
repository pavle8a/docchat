-- Phase 6: the shared "Try the demo" account is read-only.
-- Run once in Supabase: Dashboard > SQL Editor > New query > paste > Run.
--
-- Every visitor who clicks "Try the demo" logs into the same account, so
-- nobody may change its documents. The account is marked with
-- app_metadata.demo = true (set by `npm run setup-demo`; users can't change
-- their own app_metadata). The app hides the buttons, and these policies make
-- the database itself refuse the changes, even for a request sent by hand.

-- True when the logged-in user is the demo account.
create or replace function public.is_demo_user()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'demo')::boolean, false);
$$;

revoke execute on function public.is_demo_user from public, anon;
grant execute on function public.is_demo_user to authenticated;

-- "as restrictive" means: this rule must ALSO pass, on top of the existing
-- "users change their own rows" policies. Reading stays allowed.
create policy "Demo account can't add documents" on public.documents
  as restrictive for insert to authenticated with check (not public.is_demo_user());
create policy "Demo account can't change documents" on public.documents
  as restrictive for update to authenticated using (not public.is_demo_user());
create policy "Demo account can't delete documents" on public.documents
  as restrictive for delete to authenticated using (not public.is_demo_user());

create policy "Demo account can't add chunks" on public.chunks
  as restrictive for insert to authenticated with check (not public.is_demo_user());
create policy "Demo account can't delete chunks" on public.chunks
  as restrictive for delete to authenticated using (not public.is_demo_user());

create policy "Demo account can't upload files" on storage.objects
  as restrictive for insert to authenticated with check (not public.is_demo_user());
create policy "Demo account can't delete files" on storage.objects
  as restrictive for delete to authenticated using (not public.is_demo_user());
