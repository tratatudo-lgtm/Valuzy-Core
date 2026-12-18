import type {PoolClient} from 'pg';
import {expect,it,vi} from 'vitest';
import {readApprovedWorkOrderSource} from './work-order-source';

const document={base:2250,tax:518,total:2768,internalNotes:'Interno',
 lines:[{kind:'material',item:null,label:'Cabo',qty:'2,5',unit:'m',cost:'8',margin:'20',
  unitPrice:1000,discount:'10',vat:'23',net:2250,tax:518,total:2768}]};
const row={request_id:'pedido-1',request_version:3,revision:2,client_id:'cliente-1',decided_at:new Date(0),
 reference:'ORC-1',site:'Local',contact:'Receção',notes:'Nota só do pedido',document};
const withRows=(...rows:unknown[])=>({query:vi.fn().mockResolvedValue({rows})}) as unknown as PoolClient;

it('preserva os valores aprovados por linha e no total, sem consultar o inventário ou recalcular',async()=>{
 const db=withRows(row);
 const first=await readApprovedWorkOrderSource(db,'pedido-1');
 expect(await readApprovedWorkOrderSource(db,'pedido-1')).toEqual(first);
 expect(first?.origin).toEqual({requestId:'pedido-1',quoteRevision:2});
 expect(first?.contact).toBe('Receção');
 expect(JSON.stringify(first)).not.toMatch(/Nota só do pedido|Interno|internalNotes|margin|cost/);
 expect(first?.pricing).toEqual({currency:'EUR',baseCents:2250,taxCents:518,totalCents:2768});
 expect(first?.lines).toEqual([{kind:'material',item:null,label:'Cabo',qty:'2,5',unit:'m',discount:'10',vat:'23',
  unitPriceCents:1000,netCents:2250,taxCents:518,totalCents:2768}]);
 expect(db.query).toHaveBeenCalledWith(expect.stringContaining("q.decision='accepted'"),['pedido-1']);
});
it('não prepara uma ordem sem uma aprovação acessível',async()=>{
 expect(await readApprovedWorkOrderSource(withRows(),'pedido-2')).toBeNull();
});
it.each([{...document,total:2767},{...document,lines:[{...document.lines[0],net:2249}]},{...document,lines:[]}])
 ('não usa um retrato comercial inconsistente ou incompleto',async corrupt=>{
  await expect(readApprovedWorkOrderSource(withRows({...row,document:corrupt}),'pedido-1')).rejects.toMatchObject({code:'QUOTE_SNAPSHOT'});
 });
