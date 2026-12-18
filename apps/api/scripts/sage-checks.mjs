import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {gzipSync} from 'node:zlib';

export async function prepareSageFixture(){
 const directory=await mkdtemp(join(tmpdir(),'valuzy-sage-test-'));
 const path=join(directory,'report.json');
 const report={date:'2000-01-02',inventory:{pcmCents:119,pcuCents:121,pcmDifferenceCents:1,pcuDifferenceCents:2}};
 await writeFile(join(directory,'records.gz'),gzipSync(JSON.stringify([
  ['I',1,1,'FICTICIO',{name:'Artigo de teste',qty:'1',unit:'un'}],
  ['C',2,1,'CLIENTE-TESTE',{name:'Cliente de teste'}]
 ])),{mode:0o600});
 const search='/sage/search';
 const query={kind:'I',q:'',page:1,repeated:false};
 return {directory,clear:()=>rm(directory,{recursive:true,force:true}),async verify(request,developer,otherProfiles){
  await writeFile(path,JSON.stringify(report),{mode:0o600});
  for(const token of [undefined,...otherProfiles]){
   const {data,response}=await request('POST',search,{token,body:query,status:token?403:401});
   assert.ok(!Object.hasOwn(data,'report')&&!Object.hasOwn(data,'rows'));
   assert.equal(response.headers.get('cache-control'),'no-store');
  }
  const {data,response}=await request('POST',search,{token:developer,body:query});
  assert.deepEqual(data.report,report);
  assert.equal(data.rows[0].code,'FICTICIO');
  assert.equal(response.headers.get('cache-control'),'no-store');
  assert.deepEqual((await request('POST',search,{token:developer,body:{...query,kind:'C'}})).data.report,
   {date:report.date,inventory:null});
  await writeFile(path,JSON.stringify({wrong:true}),{mode:0o600});
  const bad=await request('POST',search,{token:developer,body:query,status:500});
  assert.deepEqual(bad.data,{error:{message:'Erro ao consultar o arquivo.'}});
  await rm(path);
  const missing=await request('POST',search,{token:developer,body:query});
  assert.equal(missing.data.report,null);
  assert.equal(missing.data.rows[0].code,'FICTICIO');
 }};
}
