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
