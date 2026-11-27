-- Existing RLS policies remain unchanged.
do $$ begin
 if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='private_marks_v22') then
 alter publication supabase_realtime add table public.private_marks_v22;
 end if;
end $$;
