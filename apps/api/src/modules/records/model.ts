import { z } from 'zod';
const text=(max:number)=>z.string().trim().max(max);
const required=(max:number)=>text(max).min(1);
const notes=text(4000);
const amount=z.string().trim().regex(/^-?\d{1,15}([.,]\d{1,2})?$/).transform(v=>{
  const [whole,fraction='']=v.replace('-','').split(/[.,]/);
  return (v.startsWith('-')?'-':'')+whole+fraction.padEnd(2,'0');
});
export const article=z.object({
  reference:required(128),product:required(500),unit:required(20),location:text(160),notes,
  quantity:z.string().trim().regex(/^-?\d{1,15}([.,]\d{1,3})?$/).transform(v=>v.replace(',','.')),
  pcm:amount,pcu:amount,as_of:z.string().date()
}).strict();
export const supplier=z.object({
  supplier_number:required(32),name:required(160),kind:z.enum(['person','company']),
  nif:text(32),phone:text(40),email:z.union([z.literal(''),text(254).email()]),
  address:text(200),city:text(100),postal_code:text(20),postal_city:text(100),
  country:z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/),zone:text(100),payment_terms:text(80),
  discount_pct:z.string().trim().regex(/^(?:\d{1,3}([.,]\d{1,2})?)?$/)
    .transform(v=>v?v.replace(',','.'):null).refine(v=>v===null||Number(v)<=100),notes
}).strict().refine(v=>v.country!=='PT'||!v.nif||/^\d{9}$/.test(v.nif.replace(/ /g,'')));
export const schemas={inventory:article,suppliers:supplier};
export type Section=keyof typeof schemas;
export type Input=z.infer<typeof supplier>|z.infer<typeof article>;
