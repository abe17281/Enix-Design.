-- Run once in Supabase Dashboard > SQL Editor.
create table if not exists public.message_replies (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages(id) on delete cascade,
  reply_text text not null check (length(trim(reply_text)) > 0),
  replied_by uuid references auth.users(id) on delete set null,
  replied_by_email text,
  created_at timestamptz not null default now()
);
alter table public.message_replies enable row level security;
drop policy if exists "Admins read message replies" on public.message_replies;
create policy "Admins read message replies" on public.message_replies
 for select to authenticated using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
-- Inserts are performed only by the Edge Function using the service-role key.
revoke insert, update, delete on public.message_replies from anon, authenticated;
grant select on public.message_replies to authenticated;
