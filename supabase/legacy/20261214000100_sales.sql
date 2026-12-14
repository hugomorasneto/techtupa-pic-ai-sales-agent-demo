-- Standalone Supabase exercise. Install only in an empty local project.
create schema proof;
revoke all on schema proof from public, anon, authenticated;
grant usage on schema proof to authenticated;
create table proof.agents (
  agent text primary key, product text not null, may_draft boolean not null,
  unique(agent,product)
);
create table proof.offers (
  offer text primary key, product text not null, current_offer boolean not null,
  monthly_brl numeric(9,2) not null check(monthly_brl>0), unique(offer,product)
);
create unique index current_plan on proof.offers(product) where current_offer;
create table proof.listings (
  company text primary key, product text not null, evidence text not null,
  signal text, contact text, unique(company, product)
);
create table proof.leads (
  visitor uuid not null default auth.uid(), company text not null,
  agent text not null, product text not null, interested boolean not null default false,
  primary key(visitor,company), unique(visitor,company,product),
  foreign key(agent,product) references proof.agents(agent,product),
  foreign key(company,product) references proof.listings(company,product)
);
create table proof.proposals (
  visitor uuid not null default auth.uid(), company text not null, product text not null,
  offer text not null, id uuid primary key default gen_random_uuid(),
  monthly_brl numeric(9,2) not null check(monthly_brl>0),
  status text not null default 'draft' check(status='draft'),
  unique(visitor,company,offer),
  foreign key(visitor,company,product) references proof.leads(visitor,company,product),
  foreign key(offer,product) references proof.offers(offer,product)
);
alter table proof.agents enable row level security;
alter table proof.offers enable row level security;
alter table proof.listings enable row level security;
alter table proof.leads enable row level security;
alter table proof.proposals enable row level security;
revoke all on all tables in schema proof from public, anon, authenticated;
grant select on proof.leads, proof.proposals to authenticated;
create policy own_leads on proof.leads for select to authenticated using(visitor=(select auth.uid()));
create policy own_drafts on proof.proposals for select to authenticated using(visitor=(select auth.uid()));

-- Mutations use the verified subject only. Definer functions must enforce their own scope.
create function public.proof_step(p_action text,p_company text) returns text
language plpgsql security definer set search_path='' as $$
declare
  actor uuid := auth.uid();
  prospect proof.leads;
  plan proof.offers;
  draft uuid;
begin
  if actor is null then raise exception 'Authentication required'; end if;
  if p_action='qualify' then
    insert into proof.leads(visitor,company,agent,product)
    select actor,l.company,a.agent,a.product from proof.listings l join proof.agents a using(product)
    where a.agent='Astrid' and l.company=p_company and l.signal in ('kit','combo','frozen','scheduled')
      and nullif(trim(l.evidence),'') is not null and nullif(trim(l.contact),'') is not null
    on conflict(visitor,company) do nothing;
  end if;
  select * into prospect from proof.leads where visitor=actor and company=p_company for update;
  if not found then raise exception 'Qualified lead required'; end if;
  if p_action='qualify' then return prospect.company; end if;
  if p_action='interest' then
    update proof.leads set interested=true where visitor=actor and company=p_company and not interested;
    return 'interested';
  end if;
  if p_action is distinct from 'draft' or not prospect.interested or not exists
    (select 1 from proof.agents where agent=prospect.agent and may_draft) then
    raise exception 'Draft unavailable';
  end if;
  select * into strict plan from proof.offers where product=prospect.product and current_offer for share;
  insert into proof.proposals(visitor,company,product,offer,monthly_brl)
    values(actor,p_company,plan.product,plan.offer,plan.monthly_brl)
    on conflict(visitor,company,offer) do nothing;
  select id into strict draft from proof.proposals
    where visitor=actor and company=p_company and offer=plan.offer;
  return draft::text;
end;
$$;
revoke all on function public.proof_step(text,text) from public,anon,authenticated;
grant execute on function public.proof_step(text,text) to authenticated;
