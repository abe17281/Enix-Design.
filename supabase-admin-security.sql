-- Enix Design: tighten database and Storage permissions.
-- Run this AFTER the original supabase-schema.sql in Supabase SQL Editor.
-- Grant admin access only through trusted Supabase Auth app_metadata (not user_metadata).

-- Ensure RLS is enabled.
alter table public.projects enable row level security;
alter table public.gallery_images enable row level security;
alter table public.testimonials enable row level security;
alter table public.messages enable row level security;
alter table public.site_settings enable row level security;

-- Remove existing policies on these tables so an older broad authenticated policy
-- cannot accidentally continue granting access alongside the new policies.
do $$
declare pol record;
begin
  for pol in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in ('projects','gallery_images','testimonials','messages','site_settings')
  loop
    execute format('drop policy if exists %I on %I.%I', pol.policyname, pol.schemaname, pol.tablename);
  end loop;
end $$;

-- Public visitors may read published portfolio items and public site settings.
create policy "Public read published projects" on public.projects
  for select to anon, authenticated using (published = true);
create policy "Public read published gallery" on public.gallery_images
  for select to anon, authenticated using (published = true);
create policy "Public read published testimonials" on public.testimonials
  for select to anon, authenticated using (published = true);
create policy "Public read site settings" on public.site_settings
  for select to anon, authenticated using (true);

-- Anyone can submit a contact enquiry, but nobody public can read or change messages.
create policy "Anyone can submit a message" on public.messages
  for insert to anon, authenticated
  with check (
    length(trim(sender_name)) > 0
    and length(trim(sender_email)) > 3
    and length(trim(message)) > 0
  );

-- Only a trusted administrator can manage portfolio content and enquiries.
-- Set role=admin in app_metadata for the owner's Auth user (instructions in README).
create policy "Admin manage projects" on public.projects
  for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
create policy "Admin manage gallery" on public.gallery_images
  for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
create policy "Admin manage testimonials" on public.testimonials
  for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
create policy "Admin manage messages" on public.messages
  for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
create policy "Admin manage site settings" on public.site_settings
  for all to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Storage: keep public image delivery, but restrict uploads/updates/deletes to admins.
drop policy if exists "Public view portfolio media" on storage.objects;
drop policy if exists "Authenticated upload portfolio media" on storage.objects;
drop policy if exists "Authenticated update portfolio media" on storage.objects;
drop policy if exists "Authenticated delete portfolio media" on storage.objects;
drop policy if exists "Admin upload portfolio media" on storage.objects;
drop policy if exists "Admin update portfolio media" on storage.objects;
drop policy if exists "Admin delete portfolio media" on storage.objects;

create policy "Public view portfolio media" on storage.objects
  for select to anon, authenticated using (bucket_id = 'portfolio-media');
create policy "Admin upload portfolio media" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'portfolio-media' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
create policy "Admin update portfolio media" on storage.objects
  for update to authenticated
  using (bucket_id = 'portfolio-media' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check (bucket_id = 'portfolio-media' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
create policy "Admin delete portfolio media" on storage.objects
  for delete to authenticated
  using (bucket_id = 'portfolio-media' and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
