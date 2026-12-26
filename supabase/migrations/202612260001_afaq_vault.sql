create table public.afaq_vault (
 owner uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 revision uuid not null default gen_random_uuid(),
 payload text not null check (octet_length(payload) between 84 and 4000000),
 saved_at timestamptz not null default now()
);
alter table public.afaq_vault enable row level security;
revoke all on public.afaq_vault from public, anon, authenticated;
grant select, delete, insert(payload), update(payload) on public.afaq_vault to authenticated;
create policy own_vault on public.afaq_vault for all to authenticated
 using ((select auth.uid())=owner) with check ((select auth.uid())=owner);
create function public.afaq_revision() returns trigger language plpgsql set search_path='' as $$
begin new.revision=gen_random_uuid(); new.saved_at=now(); return new; end $$;
revoke execute on function public.afaq_revision() from public,anon,authenticated;
create trigger revision before update on public.afaq_vault for each row execute function public.afaq_revision();