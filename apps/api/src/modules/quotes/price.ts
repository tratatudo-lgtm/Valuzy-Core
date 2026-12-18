import type {Proposal} from './model';
import {AppError} from '../../lib/errors';

function scaled(v:string,digits=2){
 const [a,b='']=v.split(/[.,]/);
 return BigInt(a+b.padEnd(digits,'0'));
}
const round=(a:bigint,b:bigint)=>(a+b/2n)/b;
function cents(v:bigint){
 if(v>999999999999n)throw new AppError(400,'LIMIT','O montante excede o limite do orçamento.');
 return Number(v);
}
// Percentagem sobre o valor líquido sem IVA, com sinal e duas casas decimais.
export function effectiveMargin(net:bigint,cost:bigint){
 if(net===0n)return null;
 const delta=net-cost;
 const bps=round((delta<0n?-delta:delta)*10000n,net);
 return (delta<0n&&bps>0n?'-':'')+String(bps/100n)+'.'+String(bps%100n).padStart(2,'0');
}
export function price(input:Proposal){
 let base=0n,tax=0n,costs=0n;
 const lines=input.lines.map(v=>{
  const qty=scaled(v.qty,3),cost=scaled(v.cost);
  const rate=scaled(v.margin);
  const unitPrice=v.pricingMode==='markup'?round(cost*(10000n+rate),10000n):round(cost*10000n,10000n-rate);
  const gross=round(unitPrice*qty,1000n);
  const discount=round(gross*scaled(v.discount),10000n);
  const net=gross-discount;
  const vat=round(net*scaled(v.vat),10000n);
  base+=net;tax+=vat;costs+=round(cost*qty,1000n);
  return {...v,unitPrice:cents(unitPrice),net:cents(net),tax:cents(vat),total:cents(net+vat)};
 });
 return {lines,terms:input.terms,validUntil:input.validUntil,customerNotes:input.customerNotes,
  internalNotes:input.internalNotes,base:cents(base),tax:cents(tax),total:cents(base+tax),costs:cents(costs),
  effectiveMargin:effectiveMargin(base,costs)};
}
