begin;
create table if not exists public.study_partner_v33 (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 partner_id uuid references auth.users(id) on delete cascade, expires_at timestamptz not null default now()+interval '15 minutes', accepted boolean not null default false,
 check(owner_id <> partner_id));
alter table public.study_partner_v33 enable row level security;
revoke all on public.study_partner_v33 from public, anon, authenticated;
grant select,delete on public.study_partner_v33 to authenticated;
create policy partner_read_v33 on public.study_partner_v33 for select to authenticated using (auth.uid() in (owner_id,partner_id));
create policy partner_delete_v33 on public.study_partner_v33 for delete to authenticated using (auth.uid() in (owner_id,partner_id));
create function public.partner_invite_v33() returns uuid language plpgsql security definer set search_path='' as $$ declare code uuid; begin
 if auth.uid() is null then raise exception 'Sign in'; end if;
 delete from public.study_partner_v33 where owner_id=auth.uid() and partner_id is null;
 insert into public.study_partner_v33(owner_id) values(auth.uid()) returning id into code; return code; end $$;
create function public.partner_join_v33(code uuid) returns void language plpgsql security definer set search_path='' as $$ begin
 if auth.uid() is null then raise exception 'Sign in'; end if;
 update public.study_partner_v33 set partner_id=auth.uid() where id=code and owner_id<>auth.uid() and partner_id is null and expires_at>now();
 if not found then raise exception 'Invalid or expired invite'; end if; end $$;
create function public.partner_accept_v33(code uuid) returns void language plpgsql security definer set search_path='' as $$ begin
 update public.study_partner_v33 set accepted=true where id=code and owner_id=auth.uid() and partner_id is not null and expires_at>now(); if not found then raise exception 'Invite unavailable'; end if; end $$;
create function public.partner_name_v33(code uuid) returns text language sql security definer set search_path='' as $$ select left(coalesce(u.raw_user_meta_data->>'display_name','Study partner'),80) from public.study_partner_v33 p join auth.users u on u.id=case when p.owner_id=auth.uid() then p.partner_id else p.owner_id end where p.id=code and auth.uid() in (p.owner_id,p.partner_id) $$;
revoke all on function public.partner_invite_v33(),public.partner_join_v33(uuid),public.partner_accept_v33(uuid),public.partner_name_v33(uuid) from public,anon;
grant execute on function public.partner_invite_v33(),public.partner_join_v33(uuid),public.partner_accept_v33(uuid),public.partner_name_v33(uuid) to authenticated;
create policy partner_marks_read_v33 on public.private_marks_v22 for select to authenticated using (exists(select 1 from public.study_partner_v33 p where p.accepted and ((p.owner_id=auth.uid() and p.partner_id=private_marks_v22.user_id) or (p.partner_id=auth.uid() and p.owner_id=private_marks_v22.user_id))));
commit;
