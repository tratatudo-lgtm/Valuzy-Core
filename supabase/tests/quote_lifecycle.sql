-- Apenas numa base de teste com as migrações 0001 a 0020 aplicadas.
begin;
insert into valuzy_core.users(id,email,name,password_hash,role,must_change_password) values
 ('10000000-0000-0000-0000-000000000001','quote-editor@example.invalid','Teste Editor','não utilizável','commercial',false),
 ('10000000-0000-0000-0000-000000000002','quote-approver@example.invalid','Teste Aprovador','não utilizável','commercial',false);
insert into valuzy_core.user_permissions(user_id,module,can_view,can_create,can_edit,can_approve) values
 ('10000000-0000-0000-0000-000000000001','requests',true,true,true,false),
 ('10000000-0000-0000-0000-000000000001','quotes',true,true,true,false),
 ('10000000-0000-0000-0000-000000000002','requests',true,false,false,false),
 ('10000000-0000-0000-0000-000000000002','quotes',true,false,false,true);
insert into valuzy_core.clients(id,name,kind,origin,created_by,updated_by) values
 ('20000000-0000-0000-0000-000000000001','Cliente de teste','company','other',
 '10000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001');
insert into valuzy_core.request_versions(id,client_id,contact,site,description,assignee,stage,next_step,author) values
 ('30000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','Contacto','Local','Trabalho',
  '10000000-0000-0000-0000-000000000001','quote','Orçamento','10000000-0000-0000-0000-000000000001');
-- Versão histórica emitida dois dias antes, para testar a ordem cronológica.
insert into valuzy_core.request_versions(id,client_id,contact,site,description,assignee,stage,next_step,author) values
 ('30000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000001','Contacto','Local','Trabalho',
  '10000000-0000-0000-0000-000000000001','quote','Orçamento','10000000-0000-0000-0000-000000000001');
insert into valuzy_core.quote_versions(request_id,request_version,revision,document,author,created_at) values (
 '30000000-0000-0000-0000-000000000002',1,1,jsonb_build_object(
  'validUntil',to_char(statement_timestamp() at time zone 'Europe/Lisbon','YYYY-MM-DD'),
  'company',jsonb_build_object('name','Empresa de teste','nif','123456789','country','PT','phone','+351 212 345 678')),
 '10000000-0000-0000-0000-000000000001',now()-interval '2 days');
-- Proposta enviada há três dias, válida até ontem; datas fixadas na preparação dos dados.
insert into valuzy_core.request_versions(id,client_id,contact,site,description,assignee,stage,next_step,author) values
 ('30000000-0000-0000-0000-000000000003','20000000-0000-0000-0000-000000000001','Contacto','Local','Trabalho',
  '10000000-0000-0000-0000-000000000001','quote','Orçamento','10000000-0000-0000-0000-000000000001');
insert into valuzy_core.quote_versions(request_id,request_version,revision,document,author,created_at,sent_at,sent_by,sent_date)
 select '30000000-0000-0000-0000-000000000003',1,1,jsonb_build_object(
  'validUntil',(today-1)::text,'company',jsonb_build_object('name','Empresa de teste','nif','123456789','phone','212345678')),
  '10000000-0000-0000-0000-000000000001',(today-4)::timestamp at time zone 'Europe/Lisbon',
  (today-3)::timestamp at time zone 'Europe/Lisbon','10000000-0000-0000-0000-000000000001',today-3
 from (select (statement_timestamp() at time zone 'Europe/Lisbon')::date as today) clock;
set local role valuzy_app;
do $$
declare
 editor constant uuid:='10000000-0000-0000-0000-000000000001';
 approver constant uuid:='10000000-0000-0000-0000-000000000002';
 req constant uuid:='30000000-0000-0000-0000-000000000001';
 old_req constant uuid:='30000000-0000-0000-0000-000000000002';
 expired_req constant uuid:='30000000-0000-0000-0000-000000000003';
 today date:=(statement_timestamp() at time zone 'Europe/Lisbon')::date;
 doc jsonb:=jsonb_build_object('validUntil',(today+1)::text,'company',jsonb_build_object('name','Empresa de teste','nif','123456789','country','PT','email','comercial@example.invalid'));
 affected integer;
begin
 perform set_config('valuzy_core.business_actor',editor::text,true);
 insert into valuzy_core.quote_versions(request_id,request_version,revision,document,author) values
 (req,1,1,jsonb_build_object('validUntil',(today-1)::text),editor);
 begin
  update valuzy_core.quote_versions set sent_at=now(),sent_by=editor,sent_date=today where request_id=req and revision=1;
  raise exception 'Enviou uma versão expirada';
 exception when sqlstate 'V0011' then null;
 end;
 insert into valuzy_core.quote_versions(request_id,request_version,revision,document,author) values (req,1,2,doc,editor);
 begin
  update valuzy_core.quote_versions set sent_at=now(),sent_by=editor,sent_date=today where request_id=req and revision=1;
  raise exception 'Enviou uma versão substituída';
 exception when sqlstate 'V0010' then null;
 end;
 perform set_config('valuzy_core.business_actor',approver::text,true);
 begin
  update valuzy_core.quote_versions set sent_at=now(),sent_by=approver,sent_date=today where request_id=req and revision=2;
  raise exception 'Apenas com permissão de aprovação conseguiu marcar envio';
 exception when insufficient_privilege then null;
 end;
 begin
  update valuzy_core.quote_versions set decision='accepted',evidence='Prova teste',decided_by=approver,
   response_date=today,response_channel='email' where request_id=req and revision=2;
  raise exception 'Aprovou uma versão que não foi enviada';
 exception when sqlstate 'V0010' then null;
 end;
 perform set_config('valuzy_core.business_actor',editor::text,true);
 begin
  update valuzy_core.quote_versions set sent_at=now(),sent_by=editor,sent_date=today-1 where request_id=req and revision=2;
  raise exception 'Aceitou envio anterior à criação da versão';
 exception when sqlstate 'V0014' then null;
 end;
 begin
  update valuzy_core.quote_versions set sent_at=now(),sent_by=editor,sent_date=today+1 where request_id=req and revision=2;
  raise exception 'Aceitou envio futuro';
 exception when sqlstate 'V0014' then null;
 end;
 update valuzy_core.quote_versions set sent_at=now(),sent_by=editor,sent_date=today where request_id=req and revision=2;
 get diagnostics affected=row_count;
 if affected<>1 then raise exception 'Não marcou o envio'; end if;
 begin
  update valuzy_core.quote_versions set decision='accepted',evidence='Prova teste',decided_by=editor,
   response_date=today,response_channel='email' where request_id=req and revision=2;
  raise exception 'Apenas com permissão de edição conseguiu aprovar';
 exception when insufficient_privilege then null;
 end;
 perform set_config('valuzy_core.business_actor',approver::text,true);
 begin
  update valuzy_core.quote_versions set decision='accepted',evidence='Prova teste',decided_by=approver,
   response_date=today+1,response_channel='email' where request_id=req and revision=2;
  raise exception 'Aceitou uma data futura';
 exception when sqlstate 'V0012' then null;
 end;
 update valuzy_core.quote_versions set decision='accepted',evidence='Prova teste',decided_by=approver,
  response_date=today,response_channel='email' where request_id=req and revision=2;
 get diagnostics affected=row_count;
 if affected<>1 then raise exception 'Não registou a aprovação'; end if;
 update valuzy_core.quote_versions set decision='declined' where request_id=req and revision=2;
 get diagnostics affected=row_count;
 if affected<>0 then raise exception 'Alterou a decisão anterior'; end if;
 perform set_config('valuzy_core.business_actor',editor::text,true);
 begin
  insert into valuzy_core.quote_versions(request_id,request_version,revision,document,author) values (req,1,3,doc,editor);
  raise exception 'Criou nova versão depois da aprovação';
 exception when sqlstate 'V0010' then null;
 end;
 if valuzy_core.quote_company_ready('{"name":"Teste","nif":"123456789"}'::jsonb) or
    valuzy_core.quote_company_ready('{"name":"Teste","nif":"ABC","email":"comercial@example.invalid"}'::jsonb) or
    valuzy_core.quote_company_ready('{"name":"Teste","nif":"123456789","email":"comercial@example.invalid","phone":"inválido"}'::jsonb) or
    not valuzy_core.quote_company_ready(doc->'company') then
  raise exception 'Validação incorreta de identificação comercial';
 end if;
 update valuzy_core.quote_versions set sent_at=now(),sent_by=editor,sent_date=today-1 where request_id=old_req;
 perform set_config('valuzy_core.business_actor',approver::text,true);
 begin
  update valuzy_core.quote_versions set decision='declined',evidence='Prova teste',decided_by=approver,
   response_date=today-2,response_channel='phone' where request_id=old_req;
  raise exception 'Aceitou resposta anterior à data efetiva de envio';
 exception when sqlstate 'V0015' then null;
 end;
 update valuzy_core.quote_versions set decision='declined',evidence='Prova teste',decided_by=approver,
  response_date=today-1,response_channel='phone' where request_id=old_req;
 get diagnostics affected=row_count;
 if affected<>1 then raise exception 'Não aceitou resposta após envio efetivo e antes do registo'; end if;
 -- A resposta não pode ter sido comunicada depois da validade.
 begin
  update valuzy_core.quote_versions set decision='accepted',evidence='Mensagem de teste',decided_by=approver,
   response_date=today,response_channel='email' where request_id=expired_req;
  raise exception 'Aceitou uma resposta comunicada depois da validade';
 exception when sqlstate 'V0015' then null;
 end;
 begin
  update valuzy_core.quote_versions set decision='accepted',evidence='Mensagem de teste',decided_by=approver,
   response_date=today-4,response_channel='email' where request_id=expired_req;
  raise exception 'Aceitou uma resposta anterior ao envio de um orçamento expirado';
 exception when sqlstate 'V0015' then null;
 end;
 begin
  update valuzy_core.quote_versions set decision='accepted',decided_by=approver,
   response_date=today-1,response_channel='email' where request_id=expired_req;
  raise exception 'Aceitou um registo tardio sem comprovativo';
 exception when check_violation then null;
 end;
 update valuzy_core.quote_versions set decision='accepted',evidence='Mensagem de teste',decided_by=approver,
  response_date=today-1,response_channel='email' where request_id=expired_req;
 get diagnostics affected=row_count;
 if affected<>1 or not exists(select 1 from valuzy_core.quote_versions where request_id=expired_req
  and response_date=today-1 and (decided_at at time zone 'Europe/Lisbon')::date=today
  and evidence='Mensagem de teste') then
  raise exception 'Não registou separadamente a resposta no último dia e o registo tardio';
 end if;
end $$;
rollback;
