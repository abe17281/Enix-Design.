
-- Enix Design portfolio schema. Run this whole script in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.projects (
 id uuid primary key default gen_random_uuid(),
 title text not null, category text, year text, description text,
 image_urls text[] not null default '{}', published boolean not null default true,
 sort_order integer not null default 0, created_at timestamptz not null default now()
);
create table if not exists public.gallery_images (
 id uuid primary key default gen_random_uuid(),
 caption text, image_url text not null, ratio text default 'r-45',
 published boolean not null default true, sort_order integer not null default 0,
 created_at timestamptz not null default now()
);
create table if not exists public.testimonials (
 id uuid primary key default gen_random_uuid(),
 client_name text not null, quote text not null,
 published boolean not null default true, sort_order integer not null default 0,
 created_at timestamptz not null default now()
);
create table if not exists public.messages (
 id uuid primary key default gen_random_uuid(),
 sender_name text not null, sender_email text not null, topic text,
 message text not null, status text not null default 'unread'
   check (status in ('unread','read','replied')),
 created_at timestamptz not null default now()
);
create table if not exists public.site_settings (
 key text primary key, value jsonb not null
);

alter table public.projects enable row level security;
alter table public.gallery_images enable row level security;
alter table public.testimonials enable row level security;
alter table public.messages enable row level security;
alter table public.site_settings enable row level security;

-- Public visitors can only read published portfolio content.
drop policy if exists "Public read published projects" on public.projects;
create policy "Public read published projects" on public.projects for select using (published = true);
drop policy if exists "Public read published gallery" on public.gallery_images;
create policy "Public read published gallery" on public.gallery_images for select using (published = true);
drop policy if exists "Public read published testimonials" on public.testimonials;
create policy "Public read published testimonials" on public.testimonials for select using (published = true);
drop policy if exists "Public read site settings" on public.site_settings;
create policy "Public read site settings" on public.site_settings for select using (true);

-- Public contact form may insert enquiries; visitors cannot read or edit messages.
drop policy if exists "Anyone can submit a message" on public.messages;
create policy "Anyone can submit a message" on public.messages for insert
 with check (length(trim(sender_name)) > 0 and length(trim(sender_email)) > 3 and length(trim(message)) > 0);

-- Authenticated dashboard users may manage portfolio data and read/reply/manage enquiries.
do $$ declare t text; begin
 foreach t in array array['projects','gallery_images','testimonials','messages','site_settings'] loop
  execute format('drop policy if exists %I on public.%I', 'Authenticated manage '||t, t);
  execute format('create policy %I on public.%I for all to authenticated using (true) with check (true)', 'Authenticated manage '||t, t);
 end loop;
end $$;

-- Public media bucket. Only authenticated users may upload, update or delete objects.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('portfolio-media','portfolio-media',true,15728640,array['image/jpeg','image/png','image/webp','image/gif','image/avif'])
on conflict (id) do update set public=true, file_size_limit=15728640,
 allowed_mime_types=array['image/jpeg','image/png','image/webp','image/gif','image/avif'];

drop policy if exists "Public view portfolio media" on storage.objects;
create policy "Public view portfolio media" on storage.objects for select using (bucket_id='portfolio-media');
drop policy if exists "Authenticated upload portfolio media" on storage.objects;
create policy "Authenticated upload portfolio media" on storage.objects for insert to authenticated with check (bucket_id='portfolio-media');
drop policy if exists "Authenticated update portfolio media" on storage.objects;
create policy "Authenticated update portfolio media" on storage.objects for update to authenticated using (bucket_id='portfolio-media') with check (bucket_id='portfolio-media');
drop policy if exists "Authenticated delete portfolio media" on storage.objects;
create policy "Authenticated delete portfolio media" on storage.objects for delete to authenticated using (bucket_id='portfolio-media');

-- Optional: seed your current three visible testimonials from the existing website.
insert into public.testimonials (client_name,quote,published,sort_order) values
('Kehinde Ojo','Enix did an amazing job bringing my ideas to life. The designs were clean, creative and exactly what I had envisioned. Definitely someone I’d love to work with again.',true,1),
('RUNSA','From communication to final delivery, everything was seamless. I was impressed by the attention to detail and the quality of the designs. Highly recommended.',true,2),
('The Law of Preparation','Working with Enix was a great experience. He understands how to combine colours, typography and creativity to produce something truly outstanding.',true,3)
on conflict do nothing;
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
