create table public.afaq_progress(
 owner uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 revision uuid not null default gen_random_uuid(),
 payload text not null check(octet_length(payload) between 84 and 1500000),
 saved_at timestamptz not null default now()
);
alter table public.afaq_progress enable row level security;
revoke all on public.afaq_progress from public,anon,authenticated;
grant select,insert(payload),update(payload) on public.afaq_progress to authenticated;
create policy own_progress on public.afaq_progress for all to authenticated
 using ((select auth.uid())=owner) with check ((select auth.uid())=owner);
create trigger revision before update on public.afaq_progress for each row execute function public.afaq_revision();

-- Only the RPC exposes challenge totals. No names, habit labels or notes leave the devices.
create table public.afaq_pairs(
 host uuid primary key references auth.users(id) on delete cascade,
 guest uuid references auth.users(id) on delete cascade,
 invite uuid unique not null default gen_random_uuid(),
 started timestamptz not null default now(),
 host_days int[] not null default '{}', guest_days int[] not null default '{}',
 host_cheers int[] not null default '{}', guest_cheers int[] not null default '{}',
 closed boolean not null default false
);
alter table public.afaq_pairs enable row level security;
revoke all on public.afaq_pairs from public,anon,authenticated;
create index afaq_pairs_guest on public.afaq_pairs(guest);
create function public.afaq_pair(op text, code uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 me uuid:=auth.uid();
 p public.afaq_pairs%rowtype;
 d int;
begin
 if me is null then raise exception 'Sign in required'; end if;
 if op not in ('new','join','status','check','cheer','leave') or op is null then raise exception 'Invalid action'; end if;
 -- Serialize membership changes, including simultaneous joins from multiple devices.
 if op in ('new','join','leave') then perform pg_advisory_xact_lock(7514203); end if;
 select * into p from public.afaq_pairs where me in (host,guest) and not closed and started > now()-interval '7 days' for update;
 if p.host is null then
  if op='new' then
   insert into public.afaq_pairs(host) values(me) on conflict(host) do update
    set guest=null,invite=gen_random_uuid(),started=now(),closed=false,host_days='{}',guest_days='{}',host_cheers='{}',guest_cheers='{}'
    returning * into p;
  elsif op='join' then
   update public.afaq_pairs set guest=me,invite=gen_random_uuid()
    where invite=code and guest is null and host<>me and not closed and started>now()-interval '24 hours'
    returning * into p;
   if not found then return jsonb_build_object('state','invalid'); end if;
  else return jsonb_build_object('state','none');
  end if;
 elsif op='leave' then
  update public.afaq_pairs set closed=true,guest=null,invite=gen_random_uuid(),host_days='{}',guest_days='{}',host_cheers='{}',guest_cheers='{}' where host=p.host;
  return jsonb_build_object('state','none');
 end if;
 d:=floor(extract(epoch from now()-p.started)/86400)::int;
 if p.guest is null then
  return jsonb_build_object('state',case when d=0 then 'waiting' else 'expired' end,'code',case when d=0 then p.invite end);
 end if;
 if op in ('check','cheer') then
  update public.afaq_pairs set
   host_days=case when me=host and op='check' and not d=any(host_days) then array_append(host_days,d) else host_days end,
   guest_days=case when me=guest and op='check' and not d=any(guest_days) then array_append(guest_days,d) else guest_days end,
   host_cheers=case when me=host and op='cheer' and not d=any(host_cheers) then array_append(host_cheers,d) else host_cheers end,
   guest_cheers=case when me=guest and op='cheer' and not d=any(guest_cheers) then array_append(guest_cheers,d) else guest_cheers end
   where host=p.host returning * into p;
 end if;
 return jsonb_build_object('state','active','day',d+1,
  'mine',cardinality(case when me=p.host then p.host_days else p.guest_days end),
  'other',cardinality(case when me=p.host then p.guest_days else p.host_days end),
  'cheers',cardinality(case when me=p.host then p.guest_cheers else p.host_cheers end),
  'checked',d=any(case when me=p.host then p.host_days else p.guest_days end),
  'cheered',d=any(case when me=p.host then p.host_cheers else p.guest_cheers end));
end $$;
revoke execute on function public.afaq_pair(text,uuid) from public,anon;
grant execute on function public.afaq_pair(text,uuid) to authenticated;
