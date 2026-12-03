-- Additive, scoped to zFORENSE. Apply to the existing gate database, not an unrelated project.
begin;
create table if not exists jarod_pin_security.zforense_approvals (
 id text primary key, digest text not null, ip_key text not null,
 state text not null check(state in ('pending','approved','rejected','consumed','failed')),
 issued_at timestamptz not null, decision_until timestamptz not null,
 expires_at timestamptz not null, delivered boolean not null default false
);
alter table jarod_pin_security.zforense_approvals enable row level security;
revoke all on jarod_pin_security.zforense_approvals from public, anon, authenticated;
create index if not exists zforense_approval_issued on jarod_pin_security.zforense_approvals(issued_at);
create or replace function public.jarod_zforense_approval(p_secret text,p_ip text,p_action text,p_id text,p_digest text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare t timestamptz; r jarod_pin_security.zforense_approvals%rowtype; gate jsonb;
begin
 gate:=jarod_pin_security.check_gate(p_secret,'zforense',p_ip,'status',false);
 if not coalesce((gate->>'allowed')::boolean,false) then return jsonb_build_object('state','blocked','retry',60); end if;
 if p_action='health' then return jsonb_build_object('state','ready'); end if;
 if p_id is null or p_id !~ '^[a-f0-9]{32}$' then raise exception 'Invalid id'; end if;
 if p_action in ('issue','poll','delivered','failed') and (p_digest is null or p_digest !~ '^[a-f0-9]{64}$') then raise exception 'Invalid digest'; end if;
 if p_action='issue' then
  perform pg_advisory_xact_lock(hashtextextended('zforense-approval-v1',0));
  t:=clock_timestamp();
  delete from jarod_pin_security.zforense_approvals where issued_at<t-interval '1 day';
  if exists(select 1 from jarod_pin_security.zforense_approvals where issued_at>t-interval '15 seconds') then return jsonb_build_object('state','limited','retry',15); end if;
  if (select count(*) from jarod_pin_security.zforense_approvals where issued_at>t-interval '15 minutes')>=6 or
     (select count(*) from jarod_pin_security.zforense_approvals where ip_key=p_ip and issued_at>t-interval '15 minutes' and state<>'failed')>=3
  then return jsonb_build_object('state','limited','retry',900); end if;
  insert into jarod_pin_security.zforense_approvals(id,digest,ip_key,state,issued_at,decision_until,expires_at) values(p_id,p_digest,p_ip,'pending',t,t+interval '30 seconds',t+interval '120 seconds');
  return jsonb_build_object('state','pending');
 end if;
 select * into r from jarod_pin_security.zforense_approvals where id=p_id for update;
 t:=clock_timestamp();
 if not found or r.expires_at<=t or r.state in ('consumed','failed') then return jsonb_build_object('state','expired'); end if;
 if p_action in ('approve','reject') then
  if r.state='pending' and r.decision_until<=t then
   if r.delivered then update jarod_pin_security.zforense_approvals set state='rejected' where id=p_id; end if;
   return jsonb_build_object('state','expired');
  end if;
  if r.state<>'pending' then return jsonb_build_object('state','expired'); end if;
  update jarod_pin_security.zforense_approvals set state=case when p_action='approve' then 'approved' else 'rejected' end where id=p_id;
  return jsonb_build_object('state',case when p_action='approve' then 'approved' else 'rejected' end);
 end if;
 if r.digest is distinct from p_digest or r.ip_key is distinct from p_ip then return jsonb_build_object('state','expired'); end if;
 if p_action='failed' then
  update jarod_pin_security.zforense_approvals set state='failed',delivered=false where id=p_id;
  return jsonb_build_object('state','failed');
 elsif p_action='delivered' then
  if r.delivered or r.decision_until<=t then return jsonb_build_object('state','expired'); end if;
  update jarod_pin_security.zforense_approvals set delivered=true,decision_until=t+interval '30 seconds',expires_at=t+interval '120 seconds' where id=p_id;
  return jsonb_build_object('state','delivered');
 elsif p_action='poll' then
  if r.state='rejected' then return jsonb_build_object('state','rejected'); end if;
  if r.state='pending' and r.delivered and r.decision_until<=t then
   update jarod_pin_security.zforense_approvals set state='rejected' where id=p_id;
   return jsonb_build_object('state','rejected');
  end if;
  if r.state='pending' or not r.delivered then return jsonb_build_object('state',case when r.decision_until<=t then 'expired' else 'pending' end); end if;
  if r.state='approved' and r.delivered then
   update jarod_pin_security.zforense_approvals set state='consumed' where id=p_id;
   return jsonb_build_object('state','approved');
  end if;
 end if;
 return jsonb_build_object('state','expired');
end; $$;
revoke all on function public.jarod_zforense_approval(text,text,text,text,text) from public;
grant execute on function public.jarod_zforense_approval(text,text,text,text,text) to anon, authenticated, service_role;
commit;
