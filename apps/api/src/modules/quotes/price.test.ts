import {expect,it} from 'vitest';
import {proposal,decision} from './model';
import {price} from './price';
const line={kind:'material',item:null,label:'Cabo',unit:'m',qty:'2,5',cost:'8',margin:'20',discount:'10',vat:'23'};
const data={terms:'',lines:[line]};
it('aplica margem sobre a venda e desconto antes do IVA',()=>{
 expect(price(proposal.parse(data))).toMatchObject({base:2250,tax:518,total:2768,costs:2000});
});
it('arredonda por linha',()=>{
 const l={...line,qty:'1',margin:'0',cost:'0,05',discount:'0',vat:'10'};
 expect(price(proposal.parse({...data,lines:[l,l]})).total).toBe(12);
});
it.each([{qty:'0'},{margin:'100'},{cost:'-1'},{vat:'101'},{discount:'-5'},{total:1},{qty:'1,0001'}])
 ('rejeita %j',v=>expect(proposal.safeParse({...data,lines:[{...line,...v}]}).success).toBe(false));
it('exige comprovativo',()=>expect(decision.safeParse({revision:1,decision:'accepted',evidence:''}).success).toBe(false));
it('distingue margem sobre a venda e acréscimo sobre o custo',()=>{
 const common={...line,qty:'1',discount:'0',vat:'0'};
 const sale=price(proposal.parse({...data,lines:[common]}));
 const markup=price(proposal.parse({...data,lines:[{...common,pricingMode:'markup'}]}));
 expect(sale.lines[0].unitPrice).toBe(1000);
 expect(sale.effectiveMargin).toBe('20.00');
 expect(markup.lines[0].unitPrice).toBe(960);
 expect(markup.effectiveMargin).toBe('16.67');
});
it('apresenta margem efetiva negativa ou não aplicável quando a base é zero',()=>{
 const l={...line,qty:'1',discount:'25'};
 expect(price(proposal.parse({...data,lines:[l]})).effectiveMargin).toBe('-6.67');
 expect(price(proposal.parse({...data,lines:[{...l,discount:'100'}]})).effectiveMargin).toBeNull();
});
it('não aceita um artigo do inventário sem custo unitário explícito',()=>{
 expect(proposal.safeParse({...data,lines:[{...line,item:'63c76e10-bc44-43a0-8f1e-f162e5d807ef',cost:''}]}).success).toBe(false);
});
it.each(['2026-02-29','2026-04-31','2026-1-01'])('rejeita o dia inválido %s',v=>{
 expect(proposal.safeParse({...data,validUntil:v}).success).toBe(false);
});
it('aceita observações separadas e preserva uma validade real',()=>{
 expect(price(proposal.parse({...data,validUntil:'2028-02-29',customerNotes:'Para o cliente',internalNotes:'Privado'})))
  .toMatchObject({validUntil:'2028-02-29',customerNotes:'Para o cliente',internalNotes:'Privado'});
});
