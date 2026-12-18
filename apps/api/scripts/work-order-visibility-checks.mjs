import assert from 'node:assert/strict';

// Contas e ordens fictícias criadas no ensaio isolado; usar só os percursos normais da API.
export async function checkBeforeAssignment({request,call,reader,commercial,finance,other,order,origin,technician}){
 const source=`/work-orders/source/${origin.requestId}/${origin.quoteRevision}`;
 for(const token of [reader,other]){
  const {data,response}=await request('GET','/work-orders',{token});
  assert.deepEqual(data,{rows:[],more:false});
  assert.equal(response.headers.get('cache-control'),'no-store');
  await request('GET',order,{token,status:404});
 }
 assert.equal((await request('GET',source,{token:reader})).data,null);
 for(const [method,path,body] of [['POST','/work-orders',origin],['GET','/work-orders/team'],
  ['PATCH',order+'/assignment',{technicianId:technician,version:1}]]){
  await request(method,path,{token:reader,status:403,body});
 }
 const {data:commercialOrder}=await request('GET',order,{token:commercial});
 assert.deepEqual(commercialOrder.pricing,(await call('GET',order)).pricing);
 const {data:financeList}=await request('GET','/work-orders',{token:finance});
 assert.equal(financeList.rows[0].pricing.totalCents,2768);
}

export async function checkAssigned({request,call,reader,other,order,origin,another,otherOrigin,id}){
 const source=({requestId,quoteRevision})=>`/work-orders/source/${requestId}/${quoteRevision}`;
 const {data,response}=await request('GET',order,{token:reader});
 assert.equal(data.pricing,null);
 assert.deepEqual(data.lines,[{label:'Montagem da bancada',qty:'2,5',unit:'h'}]);
 assert.equal(response.headers.get('cache-control'),'no-store');
 const {data:mine}=await request('GET','/work-orders',{token:reader});
 assert.deepEqual(mine.rows.map(({id,pricing})=>({id,pricing})),[{id,pricing:null}]);
 assert.equal(mine.more,false);
 assert.deepEqual((await request('GET','/work-orders?page=2',{token:reader})).data,{rows:[],more:false});
 assert.equal((await request('GET',source(origin),{token:reader})).data.id,id);
 assert.equal((await request('GET',source(otherOrigin),{token:reader})).data,null);
 await request('GET',another,{token:reader,status:404});
 const {data:otherUpdate}=await request('PATCH',another+'/status',{token:reader,status:404,
  body:{status:'in_progress',version:2}});
 const {data:missingUpdate}=await request('PATCH','/work-orders/00000000-0000-4000-8000-000000000000/status',{
  token:reader,status:404,body:{status:'in_progress',version:2}});
 assert.deepEqual(otherUpdate,missingUpdate);
 await request('PATCH',another+'/status',{token:other,status:403,body:{status:'in_progress',version:2}});
 assert.equal((await call('GET','/work-orders')).rows.length,2);
}
