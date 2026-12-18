import type {PoolClient} from 'pg';
import {expect,it,vi} from 'vitest';
import {readApprovedWorkOrderSource} from './work-order-source';

it('usa a versão aprovada e devolve uma origem estável sem notas, margens ou custos',async()=>{
 const query=vi.fn().mockResolvedValue({rows:[{
  request_id:'pedido-1',request_version:3,revision:2,client_id:'cliente-1',decided_at:new Date(0),
  reference:'ORC-1',site:'Local',lines:[{kind:'service',item:null,label:'Montagem',qty:'2',unit:'h',cost:'10',margin:'20'}]
 }]});
 const db={query} as unknown as PoolClient;
 const first=await readApprovedWorkOrderSource(db,'pedido-1');
 expect(await readApprovedWorkOrderSource(db,'pedido-1')).toEqual(first);
 expect(first?.origin).toEqual({requestId:'pedido-1',quoteRevision:2});
 expect(first?.lines).toEqual([{kind:'service',item:null,label:'Montagem',qty:'2',unit:'h'}]);
 expect(query).toHaveBeenCalledWith(expect.stringContaining("q.decision='accepted'"),['pedido-1']);
});
it('não prepara uma ordem sem uma aprovação acessível',async()=>{
 const db={query:vi.fn().mockResolvedValue({rows:[]})} as unknown as PoolClient;
 expect(await readApprovedWorkOrderSource(db,'pedido-2')).toBeNull();
});
