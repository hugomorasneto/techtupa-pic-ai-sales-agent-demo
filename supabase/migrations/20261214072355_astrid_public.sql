-- The operator owns the switch. Pilot access is limited to explicitly selected
-- test workspaces and shares all public limits, including the rolling network cap.
create table pic_agents.public_policy (
  singleton boolean primary key default true check (singleton),
  audience text not null default 'off' check (audience in ('off','pilot','public')),
  pilot_sessions text[] not null default '{}',
  daily integer not null default 500000 check (daily between 0 and 500000),
  monthly integer not null default 3000000 check (monthly between 0 and 3000000)
);
insert into pic_agents.public_policy default values;
create table pic_agents.public_runs (
  id uuid primary key, created_at timestamptz not null default clock_timestamp(),
  workspace text, browser_id text, network text, cohort text,
  status text not null default 'reserved' check(status in ('reserved','settled','uncertain')),
  amount int not null default 75000 check(amount>=0),
  usage jsonb, events jsonb, elapsed_ms integer
);
create index public_run_time on pic_agents.public_runs(created_at);
create index public_run_network on pic_agents.public_runs(network,created_at);
create index public_run_browser on pic_agents.public_runs(browser_id,created_at);
alter table pic_agents.public_policy enable row level security;
alter table pic_agents.public_runs enable row level security;
revoke all on pic_agents.public_policy,pic_agents.public_runs from public,anon,authenticated,service_role;
grant select on pic_agents.public_policy to service_role;
grant select,insert,update on pic_agents.public_runs to service_role;
alter table pic_agents.sessions add column browser_id text, add column issued_network text;
create index network_issuance on pic_agents.sessions(issued_network,created_at);

-- Keep the original business transaction intact behind the existing service RPC.
alter function public.pic_astrid(text,text,jsonb) set schema pic_agents;
create function public.pic_astrid(op text,v text,p jsonb) returns jsonb
language plpgsql security invoker set search_path='' set timezone='UTC' as $$
declare
  cfg pic_agents.public_policy;
  s pic_agents.sessions;
  network_id text:=p->>'network';
  family text:=p->>'cohort';
  rid uuid:=(p->>'id')::uuid;
  snapshot jsonb;
  allowed boolean;
  stamp timestamptz;
  amount_due int;
begin
  if op not in ('public_start','public_read','public_reserve','public_settle','save','reset') then
    return pic_agents.pic_astrid(op,v,p);
  end if;
  if op='public_settle' then
    -- A failed save or expired workspace must never lose the usage receipt.
    if p->>'cost' is not null and (p#>>'{usage,input}')::int>0 and (p#>>'{usage,output}')::int>0 then
      amount_due:=ceil((p#>>'{usage,input}')::numeric*0.75+(p#>>'{usage,output}')::numeric*4.50);
      if amount_due<>(p->>'cost')::int then raise exception 'invalid charge'; end if;
    end if;
    update pic_agents.public_runs set usage=p->'usage', events=p->'events',elapsed_ms=(p->>'ms')::int,
      amount=coalesce(amount_due,amount),status=case when amount_due is null then 'uncertain' else 'settled' end
      where id=rid and workspace=v and status='reserved';
    if not found then raise exception 'stale'; end if;
    return '{}'::jsonb;
  end if;
  if op='public_start' then
    perform pg_advisory_xact_lock(601442);
    if (select count(*) from pic_agents.sessions where issued_network=network_id
        and created_at>now()-interval '1 minute')>=8 then raise exception 'rate'; end if;
    snapshot:=pic_agents.pic_astrid('start',v,p);
    update pic_agents.sessions set browser_id=p->>'browser',issued_network=network_id where visitor=v;
    update pic_agents.public_runs set workspace=null,browser_id=null,network=null,cohort=null
      where workspace is not null and created_at<=now()-interval '25 hours';
  else
    snapshot:=pic_agents.pic_astrid('read',v,p);
  end if;
  if op in ('save','reset') then
    if exists(select from pic_agents.public_runs where workspace=v and status='reserved'
               and created_at>clock_timestamp()-interval '90 seconds') then raise exception 'stale'; end if;
    return pic_agents.pic_astrid(op,v,p);
  end if;
  select * into strict s from pic_agents.sessions where visitor=v;
  if op='public_reserve' then
    if rid=s.last_id then return snapshot; end if;
    if rid is null or (p->>'revision')::int is distinct from s.revision then raise exception 'stale'; end if;
    perform pg_advisory_xact_lock(601444);
    if exists(select from pic_agents.public_runs where id=rid) then raise exception 'stale'; end if;
  end if;
  stamp:=clock_timestamp();
  select * into strict cfg from pic_agents.public_policy where singleton;
  allowed:=coalesce((cfg.audience='public' or (cfg.audience='pilot' and v=any(cfg.pilot_sessions)))
    and s.expires>stamp+interval '1 minute'
    and s.browser_id ~ '^[a-f0-9]{64}$' and network_id ~ '^[a-f0-9]{64}$' and family ~ '^[a-f0-9]{64}$'
    and (select count(*) from pic_agents.public_runs where created_at>stamp-interval '24 hours'
         and (browser_id=s.browser_id or cohort=family or workspace=v))<12
    and (select count(*) from pic_agents.public_runs where created_at>stamp-interval '24 hours' and network=network_id)<30
    and (select coalesce(sum(amount),0)+75000 from pic_agents.public_runs
         where created_at>=date_trunc('day',stamp)-interval '1 minute')<=cfg.daily
    and (select coalesce(sum(amount),0)+75000 from pic_agents.public_runs
         where created_at>=date_trunc('month',stamp)-interval '1 minute')<=cfg.monthly,false);
  if op<>'public_reserve' then return snapshot||jsonb_build_object('available',allowed); end if;
  if not allowed then raise exception 'limit'; end if;
  if exists(select from pic_agents.public_runs where created_at>stamp-interval '3 seconds'
      and (browser_id=s.browser_id or workspace=v or network=network_id)) then raise exception 'cooldown'; end if;
  if exists(select from pic_agents.public_runs where workspace=v and status='reserved'
      and created_at>stamp-interval '90 seconds')
    or (select count(*) from pic_agents.public_runs where status='reserved'
      and created_at>stamp-interval '90 seconds')>=3 then raise exception 'limit'; end if;
  insert into pic_agents.public_runs(id,workspace,browser_id,network,cohort)
    values(rid,v,s.browser_id,network_id,family);
  return '{}'::jsonb;
end $$;
revoke all on function public.pic_astrid(text,text,jsonb) from public,anon,authenticated;
grant execute on function public.pic_astrid(text,text,jsonb) to service_role;
notify pgrst,'reload schema';
