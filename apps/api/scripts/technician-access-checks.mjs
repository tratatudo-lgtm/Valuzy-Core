import assert from 'node:assert/strict';

// Percursos normais com permissões antigas deliberadamente presentes na fixture.
export async function checkTechnicianModuleGuards({request,token,quotePath,requestId,item,technician,manage}) {
 const restricted = [
  ['GET','/quotes?page=1'], ['GET',quotePath], ['GET','/clients'],
  ['POST','/requests/search',{q:'',page:1}], ['GET',`/requests/${requestId}/history`],
  ['GET','/visits'], ['POST','/records/inventory/search',{q:'',page:1}],
  ['GET',`/records/inventory/${item}/history`], ['GET','/records/inventory/units'],
  ['GET','/audit'], ['POST','/sage/search',{kind:'I',q:'',page:1,repeated:false}],
 ];
 for (const [method,path,body] of restricted) await request(method,path,{token,body,status:403});
 const {data:{permissions}}=await request('GET','/permissions/me',{token});
 assert.deepEqual(permissions.filter(p=>p.view),['work_orders','calendar'].map(module=>
  ({module,view:true,create:false,edit:true,approve:false})));
 const {grantable}=await manage('GET',`/permissions/${technician}`);
 assert.deepEqual(grantable.work_orders,['view','edit']);
 assert.deepEqual(grantable.calendar,['view','edit']);
 assert.deepEqual(grantable.invoices,[]);
 await manage('PUT',`/permissions/${technician}`,{permissions:permissions.map(p=>
  p.module==='quotes'?{...p,view:true}:p)},400,'ROLE_LIMIT');
}

export async function checkTechnicianDatabase({db,actor,order,other,stock}) {
 const c=await db.connect();
 try{
  await c.query('begin read only');
  await c.query('set local role valuzy_app');
  await c.query("select set_config('valuzy_core.business_actor',$1,true)",[actor]);
  const {rows:[row]}=await c.query(`select
   (select count(*)::int from valuzy_core.quote_versions) as quotes,
   (select count(*)::int from valuzy_core.clients) as clients,
   (select count(*)::int from valuzy_core.inventory_items) as items,
   (select count(*)::int from valuzy_core.inventory_snapshots) as counts,
   (select count(*)::int from valuzy_core.request_versions) as requests,
   (select count(*)::int from valuzy_core.visits) as visits,
   (select count(*)::int from valuzy_core.work_order_sales) as sales,
   (select count(*)::int from valuzy_core.work_orders where id=$2) as other,
   (select snapshot from valuzy_core.work_orders where id=$1) as own,
   valuzy_core.work_order_stock($1) as stock,valuzy_core.work_order_stock($2) as other_stock`,[order,other]);
  assert.deepEqual(row,{quotes:0,clients:0,items:0,counts:0,requests:0,visits:0,sales:0,other:0,
   own:{reference:row.own.reference,site:row.own.site,clientName:'Cliente fictício',contact:'Receção',
    operationalNotes:'Usar a entrada lateral',lines:[{label:'Montagem da bancada',qty:'2,5',unit:'h',
     reference:stock.reference,item:stock.item}]},stock:[stock.count],other_stock:[]});
 }finally{await c.query('rollback');c.release();}
}
