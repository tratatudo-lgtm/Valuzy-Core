-- Apenas numa base de teste com as migrações 0001 a 0018 aplicadas.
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
set local role valuzy_app;
do $$
declare
 editor constant uuid:='10000000-0000-0000-0000-000000000001';
 approver constant uuid:='10000000-0000-0000-0000-000000000002';
 req constant uuid:='30000000-0000-0000-0000-000000000001';
 today date:=(statement_timestamp() at time zone 'Europe/Lisbon')::date;
 doc jsonb:=jsonb_build_object('validUntil',(today+1)::text,'company',jsonb_build_object('name','Empresa de teste'));
 affected integer;
begin
 perform set_config('valuzy_core.business_actor',editor::text,true);
 insert into valuzy_core.quote_versions(request_id,request_version,revision,document,author) values
 (req,1,1,jsonb_build_object('validUntil',(today-1)::text),editor);
 begin
  update valuzy_core.quote_versions set sent_at=now(),sent_by=editor where request_id=req and revision=1;
  raise exception 'Enviou uma versão expirada';
 exception when sqlstate 'V0011' then null;
 end;
 insert into valuzy_core.quote_versions(request_id,request_version,revision,document,author) values (req,1,2,doc,editor);
 begin
  update valuzy_core.quote_versions set sent_at=now(),sent_by=editor where request_id=req and revision=1;
  raise exception 'Enviou uma versão substituída';
 exception when sqlstate 'V0010' then null;
 end;
 perform set_config('valuzy_core.business_actor',approver::text,true);
 begin
  update valuzy_core.quote_versions set sent_at=now(),sent_by=approver where request_id=req and revision=2;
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
 update valuzy_core.quote_versions set sent_at=now(),sent_by=editor where request_id=req and revision=2;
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
end $$;
rollback;
