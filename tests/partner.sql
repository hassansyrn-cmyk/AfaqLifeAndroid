-- Disposable local PostgreSQL only. No connection to the hosted project.
begin;
create role anon;
create role authenticated;
create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid stable language sql as $$select current_setting('test.uid')::uuid$$;
grant usage on schema auth to authenticated;
insert into auth.users values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),('cccccccc-cccc-cccc-cccc-cccccccccccc');
\ir ../supabase/migrations/202612260001_afaq_vault.sql
\ir ../supabase/migrations/202612260003_horizon.sql
set local role authenticated;
do $$
declare invite uuid; r jsonb; oldrev uuid;
begin
 assert not has_table_privilege('authenticated','public.afaq_pairs','select');
 assert not has_function_privilege('anon','public.afaq_pair(text,uuid)','execute');
 perform set_config('test.uid','aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',true);
 insert into public.afaq_progress(payload) values(repeat('a',100)) returning revision into oldrev;
 update public.afaq_progress set payload=repeat('b',100) where revision=oldrev;
 assert not exists(select 1 from public.afaq_progress where revision=oldrev);
 invite:=(public.afaq_pair('new')->>'code')::uuid;
 assert invite is not null;
 perform set_config('test.uid','bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',true);
 assert not exists(select 1 from public.afaq_progress);
 r:=public.afaq_pair('join',invite);
 assert r->>'state'='active';
 perform public.afaq_pair('check');
 assert public.afaq_pair('check')->>'mine'='1';
 perform public.afaq_pair('cheer');perform public.afaq_pair('cheer');
 perform set_config('test.uid','cccccccc-cccc-cccc-cccc-cccccccccccc',true);
 assert public.afaq_pair('join',invite)->>'state'='invalid';
 perform set_config('test.uid','aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',true);
 r:=public.afaq_pair('status');
 assert r->>'cheers'='1' and r->>'other'='1' and not r?'guest';
 perform public.afaq_pair('leave');
 assert public.afaq_pair('status')->>'state'='none';
end $$;
rollback;
