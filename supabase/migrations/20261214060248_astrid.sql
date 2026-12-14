-- Only for a verified, empty Labs namespace. The V1 exercise stays in legacy/.
create schema pic_agents;
create schema sorrisync_demo;
create schema prodforge_demo;
create schema lead_automation;
revoke all on schema pic_agents,sorrisync_demo,prodforge_demo,lead_automation from public,anon,authenticated,service_role;

create table pic_agents.sessions(
  visitor text primary key check(visitor ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  expires timestamptz not null default now()+interval '1 day',
  updated_at timestamptz not null default now(),
  revision integer not null default 0,
  workspace jsonb,
  last_id uuid
);
create index cleanup on pic_agents.sessions(expires);
create index issuance on pic_agents.sessions(created_at);
create table pic_agents.offers(
  id text primary key, product text not null, name text not null, price numeric(9,2) not null check(price>0),
  scope text not null, terms text not null, current boolean not null, unique(id,product,price)
);
create unique index current_plan on pic_agents.offers(product) where current;
insert into pic_agents.offers values ('plan-1','weekly','Feito Pra Semana',149,
 'Online menu, weekly preorders and an order dashboard for one kitchen.',
 'Monthly billing in BRL. Cancel before the next billing date.',true);

create table pic_agents.companies(
  company text primary key, lead text unique, account text unique, product text not null,
  eligible boolean not null, unique(company,lead,product)
);
insert into pic_agents.companies values ('GT','L-104','A-104','weekly',true),('FR','L-105','A-105','weekly',true),('HL',null,null,'weekly',false);
create table pic_agents.leads(
  visitor text references pic_agents.sessions on delete cascade, company text, lead text not null,
  product text not null, interested boolean not null, history jsonb not null,
  updated_at timestamptz not null default now(),
  primary key(visitor,company), unique(visitor,company,lead,product),
  foreign key(company,lead,product) references pic_agents.companies(company,lead,product)
);
create table pic_agents.drafts(
  visitor text, company text, lead text not null, product text not null, offer text not null,
  price numeric(9,2) not null, ref text not null, created_at timestamptz not null default now(),
  primary key(visitor,company), unique(visitor,ref),
  foreign key(visitor,company,lead,product) references pic_agents.leads(visitor,company,lead,product) on delete cascade,
  foreign key(offer,product,price) references pic_agents.offers(id,product,price)
);
-- All amounts in micro-USD. Keep charges independent of reset or expired conversations.
create table pic_agents.limits(
  id boolean primary key default true check(id), enabled boolean not null default false,
  daily int not null default 1000000, monthly int not null default 5000000,
  per_visitor int not null default 10, parallel int not null default 3,
  tests int not null default 18, recordings int not null default 8,
  total int not null default 1000000
);
insert into pic_agents.limits default values;
create table pic_agents.runs(
  id uuid primary key, visitor text not null, created_at timestamptz not null default now(),
  purpose text not null check(purpose in ('test','record')), amount integer not null default 75000 check(amount>=0),
  status text not null default 'reserved' check(status in ('reserved','settled','uncertain')),
  usage jsonb, events jsonb
);
create index run_owner on pic_agents.runs(visitor,created_at);
create index run_time on pic_agents.runs(created_at);
do $$ declare t text; begin
  foreach t in array array['sessions','offers','companies','leads','drafts','limits','runs'] loop
    execute format('alter table pic_agents.%I enable row level security',t);
  end loop;
end $$;
revoke all on all tables in schema pic_agents from public,anon,authenticated,service_role;
grant usage on schema pic_agents to service_role;
grant select on all tables in schema pic_agents to service_role;
grant insert,update,delete on pic_agents.sessions,pic_agents.leads to service_role;
grant insert on pic_agents.drafts to service_role;
grant insert,update on pic_agents.runs to service_role;

-- Only the Edge handler can invoke this boundary. Visitor is a digest of a random server-issued bearer.
create function public.pic_astrid(op text, v text, p jsonb) returns jsonb
language plpgsql security invoker set search_path='' set timezone='UTC' as $$
declare
  s pic_agents.sessions;
  cfg pic_agents.limits;
  r pic_agents.runs;
  a pic_agents.offers;
  rid uuid := (p->>'id')::uuid;
  w jsonb := p->'state';
  l jsonb; d jsonb; c pic_agents.companies;
  n int;
begin
  if op='start' then
    perform pg_advisory_xact_lock(601442);
    delete from pic_agents.sessions where visitor in
      (select visitor from pic_agents.sessions where expires<=now() limit 50);
    if (select count(*) from pic_agents.sessions where created_at>now()-interval '1 minute')>=30
      or (select count(*) from pic_agents.sessions)>=1000 then raise exception 'rate'; end if;
    insert into pic_agents.sessions(visitor) values(v);
  end if;
  select * into s from pic_agents.sessions where visitor=v and expires>now() for update;
  if not found then raise exception 'expired'; end if;
  if op in ('start','read') or (op in ('reserve','save') and rid=s.last_id) then
    return jsonb_build_object('state',s.workspace,'revision',s.revision,'last',s.last_id,
      'offers',(select jsonb_agg(o) from pic_agents.offers o where current and product='weekly'));
  end if;
  if op='settle' then
    select * into strict r from pic_agents.runs where visitor=v and id=rid for update;
    if r.status='reserved' then
      update pic_agents.runs set usage=p->'usage', events=p->'events',
        amount=coalesce((p->>'cost')::int,r.amount),
        status=case when p->>'cost' is null then 'uncertain' else 'settled' end
        where id=rid;
    end if;
    return '{}'::jsonb;
  end if;
  if rid is null or (p->>'revision')::int is distinct from s.revision then raise exception 'stale'; end if;
  if op='reserve' then
    perform pg_advisory_xact_lock(601443); select * into strict cfg from pic_agents.limits where id;
    if not cfg.enabled or exists(select from pic_agents.runs where id=rid) then raise exception 'disabled'; end if;
    select count(*) into n from pic_agents.runs where visitor=v;
    if n>=cfg.per_visitor or exists(select from pic_agents.runs where visitor=v and
      (created_at>now()-interval '1 second' or (status='reserved' and created_at>now()-interval '2 minutes')))
      or (select count(*) from pic_agents.runs where status='reserved' and created_at>now()-interval '2 minutes')>=cfg.parallel
      or (select count(*) from pic_agents.runs where purpose=p->>'purpose')>=
        (case p->>'purpose' when 'test' then cfg.tests else cfg.recordings end)
      or (select coalesce(sum(amount),0)+75000 from pic_agents.runs)>cfg.total
      or (select coalesce(sum(amount),0)+75000 from pic_agents.runs where created_at>=date_trunc('day',now()))>cfg.daily
      or (select coalesce(sum(amount),0)+75000 from pic_agents.runs where created_at>=date_trunc('month',now()))>cfg.monthly
      then raise exception 'limit'; end if;
    insert into pic_agents.runs(id,visitor,purpose) values(rid,v,p->>'purpose');
    return '{}'::jsonb;
  end if;
  if op not in ('save','reset') or (w->>'version')::int is distinct from s.revision+1 then raise exception 'stale'; end if;
  if op='reset' then
    delete from pic_agents.leads where visitor=v;
  else
    for c in select * from pic_agents.companies where eligible loop
      l:=w->'leads'->c.company;
      if l is null then continue; end if;
      if l->>'ref' is distinct from c.lead or l->>'account' is distinct from c.account then raise exception 'invalid lead'; end if;
      insert into pic_agents.leads(visitor,company,lead,product,interested,history)
        values(v,c.company,c.lead,c.product,coalesce((l->>'interest')::boolean,false),l->'history')
        on conflict(visitor,company) do update set interested=excluded.interested,history=excluded.history,updated_at=now();
      d:=w->'drafts'->c.company;
      if d is null then continue; end if;
      if d->>'lead' is distinct from c.lead or l->>'interest' is distinct from 'true' then raise exception 'invalid draft'; end if;
      if not exists(select from pic_agents.drafts where visitor=v and company=c.company and ref=d->>'ref'
          and offer=d->'offer'->>'id' and price=(d->'offer'->>'price')::numeric) then
        select * into strict a from pic_agents.offers where product=c.product and current;
        if to_jsonb(a) is distinct from d->'offer' then raise exception 'offer changed'; end if;
        insert into pic_agents.drafts(visitor,company,lead,product,offer,price,ref)
          values(v,c.company,c.lead,c.product,a.id,a.price,d->>'ref');
      end if;
    end loop;
    if (select count(*) from jsonb_object_keys(w->'drafts'))<>(select count(*) from pic_agents.drafts where visitor=v)
      then raise exception 'invalid draft'; end if;
  end if;
  update pic_agents.sessions set workspace=w,revision=revision+1,updated_at=now(),last_id=rid where visitor=v;
  return jsonb_build_object('state',w);
end $$;
revoke all on function public.pic_astrid(text,text,jsonb) from public,anon,authenticated;
grant execute on function public.pic_astrid(text,text,jsonb) to service_role;

