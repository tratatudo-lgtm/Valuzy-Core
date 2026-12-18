// Ensaio HTTP, apenas numa base descartável local. Executar depois de npm run build.
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import {writeFile} from 'node:fs/promises';
import bcrypt from 'bcryptjs';
import pg from 'pg';
import {checkBeforeAssignment,checkAssigned} from './work-order-visibility-checks.mjs';
import {checkTechnicianDatabase,checkTechnicianModuleGuards} from './technician-access-checks.mjs';
import {checkTechnicalVisits} from './technical-visits-checks.mjs';
import {prepareSageFixture} from './sage-checks.mjs';

const {WORK_ORDERS_TEST_ADMIN, DATABASE_URL, WORK_ORDERS_TEST_FIXTURE} = process.env;
function localTestDatabase(value){
 const url=new URL(value??'');
 assert.match(url.hostname,/^(127\.0\.0\.1|localhost|\[::1\])$/);
 assert.match(url.pathname,/^\/valuzy_test(?:_[a-z0-9_]+)?$/);
 return `${url.port||5432}${url.pathname}`;
}
assert.equal(localTestDatabase(WORK_ORDERS_TEST_ADMIN),localTestDatabase(DATABASE_URL));
assert.equal(new URL(DATABASE_URL).username,'valuzy_app');
const db=new pg.Pool({connectionString:WORK_ORDERS_TEST_ADMIN});
process.env.NODE_ENV='test';
process.env.JWT_SECRET=randomUUID();
const sage=await prepareSageFixture();
process.env.SAGE_ARCHIVE_DIR=sage.directory;
const {app}=await import('../dist/app.js');
const {pool}=await import('../dist/db.js');
const server=app.listen(0,'127.0.0.1');
await once(server,'listening');
const base=`http://127.0.0.1:${server.address().port}/api`;
const id=()=>randomUUID();
const password=randomUUID();
const suffix=id().slice(0,8);
const developer=id(), approver=id(), technician=id(), disabled=id(), otherTechnician=id(), finance=id();
const owner=id(),admin=id();
const email=(role)=>`${role}-${suffix}@example.invalid`;
let checks=0;
async function request(method,path,{body,token,status=200,code}={}){
 const response=await fetch(base+path,{method,headers:{'content-type':'application/json',
  ...(token?{authorization:`Bearer ${token}`}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
 const data=await response.json();
 assert.equal(response.status,status,`${method} ${path}: ${JSON.stringify(data)}`);
 if(code)assert.equal(data.error?.code,code);
 checks++;
 return {data,response};
}
async function login(role){
 const {response}=await request('POST','/auth/login',{body:{email:email(role),password}});
 return response.headers.get('set-cookie').match(/valuzy_session=([^;]+)/)[1];
}
try{
 const {rows:[fresh]}=await db.query(`select count(*)::int as n from valuzy_core.users`);
 assert.equal(fresh.n,0,'Base descartável deve estar vazia.');
 const hashed=await bcrypt.hash(password,10);
 await db.query(`insert into valuzy_core.users(id,email,name,password_hash,role,status,must_change_password) values
  ($1,$5,'Programador de teste',$9,'developer','active',false),($2,$6,'Comercial de teste',$9,'commercial','active',false),
  ($3,$7,'Técnica de teste',$9,'technician','active',false),($4,$8,'Técnico suspenso',$9,'technician','disabled',false)`,
  [developer,approver,technician,disabled,email('developer'),email('approver'),email('technician'),email('disabled'),hashed]);
 await db.query(`insert into valuzy_core.users(id,email,name,password_hash,role,status,must_change_password) values
  ($1,$3,'Segunda técnica de teste',$5,'technician','active',false),($2,$4,'Financeiro de teste',$5,'finance','active',false)`,
  [otherTechnician,finance,email('other'),email('finance'),hashed]);
 await db.query(`insert into valuzy_core.users(id,email,name,password_hash,role,status,must_change_password) values
  ($1,$3,'Proprietário de teste',$5,'owner','active',false),($2,$4,'Administrador de teste',$5,'admin','active',false)`,
  [owner,admin,email('owner'),email('admin'),hashed]);
 await db.query(`insert into valuzy_core.user_permissions(user_id,module,can_view,can_approve,can_create,can_edit) values
  ($1,'requests',true,false,false,false),($1,'quotes',true,true,false,false),($1,'work_orders',true,false,false,false),
  ($1,'clients',true,false,false,false),($1,'inventory',true,false,false,false),($5,'requests',true,false,false,false),
  ($5,'quotes',true,false,false,false),($2,'requests',true,false,false,false),($2,'quotes',true,true,true,true),
  ($2,'clients',true,false,false,false),($2,'inventory',true,false,false,false),($2,'calendar',true,false,false,true),
  ($2,'invoices',true,false,false,false),($2,'accounts',true,false,false,false),($2,'work_orders',true,true,true,true),
  ($3,'work_orders',true,false,false,false),($4,'work_orders',true,false,false,false),($5,'work_orders',true,false,false,false),
  ($4,'calendar',true,false,false,false)`,
  [approver,technician,disabled,otherTechnician,finance]);
 await db.query(`insert into valuzy_core.company_settings(profile,updated_by) values($1,$2)`,
  [{name:'Empresa fictícia',nif:'123456789',email:'empresa@example.invalid',rates:['23'],quote:'ORC'},developer]);
 const {rows:[clock]}=await db.query(`select to_char(clock,'YYYY-MM-DD') today,to_char(clock+1,'YYYY-MM-DD') tomorrow from
  (select (now() at time zone 'Europe/Lisbon')::date as clock) t`);
 const token=await login('developer'), approvalToken=await login('approver'), reader=await login('technician');
 const other=await login('other'), financeToken=await login('finance');
 const ownerToken=await login('owner'),adminToken=await login('admin');
 await sage.verify(request,token,[ownerToken,adminToken,approvalToken,reader,financeToken]);
 const call=(method,path,body,status=200,code)=>request(method,path,{token,body,status,code}).then(r=>r.data);
 const commercial=(method,path,body)=>request(method,path,{token:approvalToken,body}).then(r=>r.data);
 const {client}=await call('POST','/clients',{name:'Cliente fictício',kind:'company',nif:'',email:'',phone:'',address:'',
  postalCode:'',city:'Lisboa',country:'PT',origin:'other',discount:'7',paymentTerms:'A 60 dias'},201);
 const inventory={product:'Material de teste',unit:'h',location:'Armazém de teste',notes:'Nota comercial do inventário',
  quantity:'15,250',pcm:'84,95',pcu:'95,10',as_of:clock.today};
 const {id:item}=await call('POST','/records/inventory/create',{fields:{...inventory,reference:'MAT-OT'}});
 await call('POST','/records/inventory/create',{fields:{...inventory,reference:'MAT-OUTRO'}});
 const stock={item,reference:'MAT-OT',count:{reference:'MAT-OT',qty:'15.250',unit:'h',asOf:clock.today}};
 assert.equal((await commercial('GET','/clients')).clients[0].paymentTerms,'A 60 dias');
 assert.equal((await commercial('GET',`/records/inventory/${item}/history`))[0].pcm,'84.95');
 const fields={contact:'Receção',site:'Lisboa · Local de teste',description:'Montagem de bancada',notes:'Notas do pedido',
  assignee:developer,stage:'visit',next_step:'Visita técnica',visit_date:null};
 const visitFixture=await checkTechnicalVisits({db,request,call,clientId:client.id,fields,clock,
  technician,otherTechnician,reader,other});
 const source=await call('POST','/requests',{client_id:client.id,fields});
 const visit=await call('POST','/visits',{request_id:source.id,request_version:source.version,date:clock.tomorrow,
  time:'10:00',minutes:30,technician:developer});
 // Simula apenas a passagem do tempo na fixture; a conclusão passa pela API normal.
 const fixture=await db.connect();
 try{
  await fixture.query('begin');
  await fixture.query('alter table valuzy_core.visits disable trigger check_visit');
  await fixture.query("update valuzy_core.visits set starts_at=now()-interval '1 hour' where id=$1",[visit.id]);
  await fixture.query('alter table valuzy_core.visits enable trigger check_visit');
  await fixture.query('commit');
 }catch(error){await fixture.query('rollback');throw error;}
 finally{fixture.release();}
 await call('PUT','/visits/'+visit.id,{version:visit.version,status:'done',result:'Medição concluída'});
 const quoteFields={...fields,stage:'quote',next_step:'Preparar orçamento'};
 const current=await call('PUT','/requests/'+source.id,{version:source.version,fields:quoteFields});
 const path='/quotes/'+source.id;
 const quote={request_version:current.version,validUntil:clock.tomorrow,terms:'A 30 dias',internalNotes:'Dado interno fictício',
  lines:[{kind:'material',item,label:'Montagem da bancada',qty:'2,5',unit:'h',cost:'8',margin:'20',discount:'10',vat:'23'}]};
 await call('POST',path,{...quote,revision:0});
 await call('POST',path,{...quote,revision:1});
 await call('POST',path+'/send',{revision:2,sentDate:clock.today});
 const origin={requestId:source.id,quoteRevision:2};
 await request('GET','/work-orders',{status:401});
 await call('POST','/work-orders',origin,409,'QUOTE_APPROVAL');
 await request('POST',path+'/decision',{token:approvalToken,body:{revision:2,decision:'accepted',
  responseDate:clock.today,channel:'email',evidence:'Aceitação fictícia'}});
 assert.equal(await call('GET',`/work-orders/source/${source.id}/2`),null);
 await request('POST','/work-orders',{token:approvalToken,body:origin,status:403});
 await call('POST','/work-orders',{...origin,quoteRevision:1},409,'QUOTE_APPROVAL');
 await call('POST','/work-orders',{...origin,totalCents:10},400,'INVALID');
 const withNotes={...origin,operationalNotes:'Usar a entrada lateral'};
 const [a,b]=await Promise.all([call('POST','/work-orders',withNotes),call('POST','/work-orders',withNotes)]);
 assert.equal(a.id,b.id);assert.equal(Number(a.created)+Number(b.created),1);
 assert.deepEqual(await call('POST','/work-orders',origin),{id:a.id,created:false});
 const order='/work-orders/'+a.id;
 const d=await call('GET',order);
 assert.equal(d.client_id,client.id);assert.equal(d.client_name,'Cliente fictício');assert.equal(d.request_version,current.version);
 assert.equal(d.quote_revision,2);assert.equal(d.status,'pending');
 assert.deepEqual(d.pricing,{currency:'EUR',baseCents:2250,taxCents:518,totalCents:2768});
 for(const token of [ownerToken,adminToken]){
  assert.deepEqual((await request('GET',order,{token})).data,d);
  assert.equal((await request('GET','/work-orders',{token})).data.rows[0].id,d.id);
 }
 assert.deepEqual(d.lines,[{item,reference:'MAT-OT',label:'Montagem da bancada',kind:'material',qty:'2,5',unit:'h',
  discount:'10',vat:'23',unitPriceCents:1000,netCents:2250,taxCents:518,totalCents:2768}]);
 assert.ok(!JSON.stringify(d).includes('Dado interno'));
 await request('GET',path,{token:financeToken});
 await checkTechnicianModuleGuards({request,token:reader,quotePath:path,requestId:source.id,item,technician,manage:call});
 await checkBeforeAssignment({request,call,reader,commercial:approvalToken,finance:financeToken,other,order,origin,technician});
 assert.ok(!(await call('GET','/work-orders/team')).some(t=>t.id===disabled||t.id===approver));
 await call('PATCH',order+'/assignment',{technicianId:disabled,version:1},409,'TECHNICIAN');
 await call('PATCH',order+'/status',{status:'completed',version:1},409,'TRANSITION');
 await call('PATCH',order+'/assignment',{technicianId:technician,version:1});
 await call('PATCH',order+'/status',{status:'in_progress',version:1},409,'STALE');
 async function acceptedOrder(){
  const second=await call('POST','/requests',{client_id:client.id,fields:quoteFields});
  const secondPath='/quotes/'+second.id;
  await call('POST',secondPath,{...quote,revision:0,request_version:second.version});
  await call('POST',secondPath+'/send',{revision:1,sentDate:clock.today});
  await call('POST',secondPath+'/decision',{revision:1,decision:'accepted',responseDate:clock.today,channel:'email',evidence:'Aceitação fictícia'});
  return {requestId:second.id,quoteRevision:1};
 }
 const otherOrigin=await acceptedOrder();
 const unrelated=await call('POST','/work-orders',otherOrigin);
 const another='/work-orders/'+unrelated.id;
 await call('PATCH',another+'/assignment',{technicianId:otherTechnician,version:1});
 await checkAssigned({request,call,reader,other,order,origin,another,otherOrigin,id:a.id,stock:stock.count});
 await checkTechnicianDatabase({db,actor:technician,order:a.id,other:unrelated.id,stock});
 await call('PATCH',order+'/assignment',{technicianId:otherTechnician,version:2});
 await request('GET',order,{token:reader,status:404});
 assert.equal((await call('GET',`/work-orders/source/${source.id}/2`)).id,a.id);
 await request('GET',`/work-orders/source/${source.id}/2`,{token:reader,status:403});
 await call('PATCH',order+'/assignment',{technicianId:technician,version:3});
 for(const [status,version] of [['in_progress',4],['completed',5]])
  await request('PATCH',order+'/status',{token:reader,body:{status,version}});
 assert.equal((await request('GET',order,{token:reader})).data.status,'completed');
 await call('PATCH',order+'/assignment',{technicianId:developer,version:6},409,'TRANSITION');
 assert.ok((await call('GET','/work-orders')).rows.some(o=>o.id===a.id&&o.status==='completed'));
 const {rows:events}=await db.query(`select action,actor_user_id,metadata from valuzy_core.audit_log
  where entity='work_order' and entity_id=$1 order by id`,[a.id]);
 assert.deepEqual(events.map(event=>event.action),['work_order_created','work_order_assigned','work_order_assigned',
  'work_order_assigned','work_order_status_changed','work_order_status_changed']);
 assert.deepEqual(events.map(event=>event.metadata.version),[1,2,3,4,5,6]);
 assert.deepEqual(events.map(event=>event.actor_user_id),[developer,developer,developer,developer,technician,technician]);
 const audit=await call('GET','/audit?action=work_order_created');
 assert.ok(audit.events.some(event=>event.entity==='work_order'&&event.target==='OT-'+a.id.slice(0,8).toUpperCase()));
 await db.query("delete from valuzy_core.user_permissions where user_id=$1 and module='work_orders'",[finance]);
 await request('GET','/work-orders',{token:financeToken,status:403});
 await request('GET',order,{token:financeToken,status:403});
 // As Ordens de trabalho mantêm-se acessíveis sem depender dos módulos comerciais.
 await db.query("delete from valuzy_core.user_permissions where user_id=$1 and module='requests'",[technician]);
 await request('GET',path,{token:reader,status:403});
 await request('GET',`/work-orders/source/${source.id}/2`,{token:reader,status:403});
 assert.ok(!Object.hasOwn((await request('GET',order,{token:reader})).data,'pricing'));
 // Ordem ativa para a inspeção visual opcional da interface.
 if(WORK_ORDERS_TEST_FIXTURE){
  const browserOrigin=await acceptedOrder();
  const active=await call('POST','/work-orders',{...browserOrigin,operationalNotes:'Usar a entrada lateral'});
  await call('PATCH','/work-orders/'+active.id+'/assignment',{technicianId:technician,version:1});
  await writeFile(WORK_ORDERS_TEST_FIXTURE,JSON.stringify({email:email('developer'),technicianEmail:email('technician'),
   password,otherTechnicianId:otherTechnician,orderId:active.id,otherId:unrelated.id,requestId:browserOrigin.requestId,...visitFixture}),{mode:0o600});
 }
 console.log(`Percurso, permissões, concorrência, montantes e auditoria: ${checks} respostas HTTP verificadas.`);
} finally {
 server.close();await pool.end();await db.end();await sage.clear();
}
