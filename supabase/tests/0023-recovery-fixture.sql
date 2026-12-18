-- Apenas para o cluster descartável criado por rehearse-0023.sh.
begin;
insert into valuzy_core.users(id,email,name,password_hash,role,must_change_password) values
 ('10000000-0000-4000-8000-000000000001','gestao@example.invalid','Gestão fictícia','inutilizável','developer',false),
 ('10000000-0000-4000-8000-000000000002','tecnico@example.invalid','Técnico fictício','inutilizável','technician',false);
insert into valuzy_core.user_permissions(user_id,module,can_view,can_edit) select
 '10000000-0000-4000-8000-000000000002',m,true,true
 from unnest(array['requests','quotes','work_orders','calendar']) m;
insert into valuzy_core.clients(id,name,kind,origin,created_by,updated_by) values
 ('20000000-0000-4000-8000-000000000001','Cliente fictício','company','other',
  '10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001');
insert into valuzy_core.request_versions(id,client_id,contact,site,description,assignee,stage,next_step,author) values
 ('30000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','Receção','Local A','Trabalho',
 '10000000-0000-4000-8000-000000000001','quote','Orçamento','10000000-0000-4000-8000-000000000001'),
 ('30000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000001','Receção','Local B','Visita',
 '10000000-0000-4000-8000-000000000001','visit','Visita','10000000-0000-4000-8000-000000000001');
insert into valuzy_core.visits(id,request_id,request_version,technician,starts_at,minutes,updated_by) values
 ('40000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000002',1,
  '10000000-0000-4000-8000-000000000002',now()+interval '1 day',30,'10000000-0000-4000-8000-000000000001');
insert into valuzy_core.quote_versions(request_id,request_version,revision,document,author) values
 ('30000000-0000-4000-8000-000000000001',1,1,jsonb_build_object(
  'validUntil',((now() at time zone 'Europe/Lisbon')::date+1)::text,
  'company',jsonb_build_object('name','Empresa fictícia','nif','123456789','email','teste@example.invalid')),
 '10000000-0000-4000-8000-000000000001');
update valuzy_core.quote_versions set sent_at=now(),sent_by=author,sent_date=(now() at time zone 'Europe/Lisbon')::date;
update valuzy_core.quote_versions set decision='accepted',evidence='Aceitação fictícia',decided_by=author,
 response_date=sent_date,response_channel='email';
insert into valuzy_core.work_orders(id,request_id,request_version,quote_revision,client_id,approved_at,
 snapshot,technician_id,status,created_by,updated_by)
 select '50000000-0000-4000-8000-000000000001',request_id,request_version,revision,
 '20000000-0000-4000-8000-000000000001',decided_at,
 '{"reference":"ORC-FICTICIO","site":"Local A","clientName":"Cliente fictício","pricing":{"totalCents":123},
 "lines":[{"label":"Montagem","qty":"1","unit":"un","totalCents":123}]}'::jsonb,
 '10000000-0000-4000-8000-000000000002','assigned',author,author from valuzy_core.quote_versions;
commit;
