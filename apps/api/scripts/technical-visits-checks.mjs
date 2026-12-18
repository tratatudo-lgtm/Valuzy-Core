import assert from 'node:assert/strict';

const report={observations:'Parede irregular',measurements:'Largura 2,50 m',materials:'Dois suportes',outcome:'Levantamento concluído'};
const visitPath=id=>`/technical-visits/${id}`;
const notFound='00000000-0000-4000-8000-000000000000';

async function simulateStart(db,id){
 const c=await db.connect();
 try{
  await c.query('begin');
  await c.query('alter table valuzy_core.visits disable trigger check_visit');
  await c.query("update valuzy_core.visits set starts_at=now()-interval '3 minutes' where id=$1",[id]);
  await c.query('alter table valuzy_core.visits enable trigger check_visit');
  await c.query('commit');
 }catch(e){await c.query('rollback');throw e;}
 finally{c.release();}
}

async function checkDbScope(db,actor,first,second){
 const c=await db.connect();
 try{
  await c.query('begin');
  await c.query('set local role valuzy_app');
  await c.query("select set_config('valuzy_core.business_actor',$1,true)",[actor]);
  const {rows:[row]}=await c.query(`select
   (select count(*)::int from valuzy_core.visits) as raw_visits,
   (select count(*)::int from valuzy_core.visit_technical_reports) as raw_reports,
   (select count(*)::int from valuzy_core.technical_visit_rows(null,$1,0)) as own,
   (select count(*)::int from valuzy_core.technical_visit_rows(null,$2,0)) as other,
   valuzy_core.save_technical_visit($2,1,0,'','','','',false) as changed`,[first,second]);
  assert.deepEqual(row,{raw_visits:0,raw_reports:0,own:1,other:0,changed:false});
 }finally{await c.query('rollback');c.release();}
}

export async function checkTechnicalVisits({db,request,call,clientId,fields,clock,technician,otherTechnician,reader,other}){
 const list='/technical-visits?from=2000-01-01';
 const requestConfig=(who)=>({token:who});
 const own=async(method,path,options={})=>(await request(method,path,{...requestConfig(reader),...options})).data;
 const theirs=async(method,path,options={})=>(await request(method,path,{...requestConfig(other),...options})).data;
 async function schedule(assignee,time,site){
  const src=await call('POST','/requests',{client_id:clientId,fields:{...fields,site,
   description:'Descrição interna de gestão',notes:'Condição comercial de teste'}});
  const visit=await call('POST','/visits',{request_id:src.id,request_version:src.version,date:clock.tomorrow,
   time,minutes:30,technician:assignee});
  return {...visit,source:src};
 }
 const team=await call('GET','/visits/team');
 assert.ok(team.some(p=>p.id===technician));
 assert.ok(team.some(p=>p.id===otherTechnician),'Agenda basta para ser elegível como técnico; Pedidos não é necessário');
 const a=await schedule(technician,'08:00','Rua de teste A');
 const b=await schedule(otherTechnician,'14:00','Rua de teste B');
 await request('GET',list,{status:401});
 await call('GET',list,undefined,403);
 const aList=await own('GET',list),bList=await theirs('GET',list);
 assert.deepEqual(aList.rows.map(r=>r.id),[a.id]);
 assert.deepEqual(Object.keys(aList.rows[0]).sort(),['client','date','id','minutes','site','status','time']);
 assert.deepEqual(bList.rows.map(r=>r.id),[b.id]);
 const v=await own('GET',visitPath(a.id));
 assert.deepEqual(Object.keys(v).sort(),['client','contact','date','id','materials','measurements','minutes',
  'observations','outcome','report_version','site','started','status','time','version']);
 assert.equal(v.site,'Rua de teste A');assert.equal(v.contact,fields.contact);assert.equal(v.client,'Cliente fictício');
 assert.doesNotMatch(JSON.stringify(v),/Condição comercial|Descrição interna|requests|pricing|result|technician/);
 assert.deepEqual(await own('GET',visitPath(b.id),{status:404}),await own('GET',visitPath(notFound),{status:404}));
 await theirs('GET',visitPath(a.id),{status:404});
 const values={...report,version:v.version,reportVersion:v.report_version,finish:false};
 await own('PUT',visitPath(b.id),{body:values,status:404});
 await theirs('PUT',visitPath(b.id),{body:values,status:403});
 await own('PUT',visitPath(a.id),{body:{...values,finish:true},status:409,code:'NOT_STARTED'});
 await own('PUT',visitPath(a.id),{body:values});
 await own('PUT',visitPath(a.id),{body:values,status:409,code:'STALE'});
 await checkDbScope(db,technician,a.id,b.id);
 await simulateStart(db,a.id);
 await own('PUT',visitPath(a.id),{body:{...values,reportVersion:1,finish:true}});
 assert.equal((await own('GET',visitPath(a.id))).status,'done');
 const completed=await own('GET',visitPath(a.id));
 for(const [key,value] of Object.entries(report))assert.equal(completed[key],value);
 await own('PUT',visitPath(a.id),{body:{...values,version:completed.version,reportVersion:2},status:409,code:'STALE'});

 const managed=(await call('GET','/visits?from=2000-01-01&page=1')).rows.find(r=>r.id===a.id);
 assert.deepEqual(managed.technical_report,report);
 assert.equal(managed.description,'Descrição interna de gestão');
 await call('PUT','/requests/'+a.source.id,{version:a.source.version,fields:{...fields,site:'Rua de teste A',stage:'quote'}});
 const quote=await call('GET','/quotes/'+a.source.id);
 assert.deepEqual(quote.visits[0].technical_report,report);
 const logged=await call('GET','/audit?action=visit_technical_saved');
 assert.ok(logged.events.length>0&&!JSON.stringify(logged).includes(report.measurements));

 await call('PUT','/visits/'+b.id,{version:b.version,date:clock.tomorrow,time:'14:00',minutes:30,technician});
 await theirs('GET',visitPath(b.id),{status:404});
 assert.equal((await own('GET',visitPath(b.id))).site,'Rua de teste B');
 return {assignedVisitId:b.id};
}
