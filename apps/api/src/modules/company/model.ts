import { z } from 'zod';
const line=(n:number)=>z.string().trim().max(n);
const series=line(16).toUpperCase().regex(/^[A-Z0-9_-]*$/);
const vat=line(6).regex(/^\d{1,3}([.,]\d{1,2})?$/)
  .transform(v=>String(Number(v.replace(',','.')))).refine(v=>Number(v)<=100);
const unit=line(20).min(1);
const distinct=(a:string[])=>new Set(a.map(x=>x.toLowerCase())).size===a.length;
const logo=z.string().max(140000).regex(/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/);
export const profile=z.object({
 name:line(160).min(1),trade:line(160),nif:line(32),country:line(2).toUpperCase().regex(/^[A-Z]{2}$/),
 address:line(200),city:line(100),postal:line(20),phone:line(40),email:z.union([z.literal(''),line(254).email()]),
 rates:z.array(vat).max(20).refine(distinct),units:z.array(unit).max(80).refine(distinct),
 quote:series,work:series,notes:line(4000),logo:z.union([z.literal(''),logo])
}).strict().refine(p=>p.country!=='PT'||!p.nif||/^\d{9}$/.test(p.nif))
.refine(p=>!p.quote||p.quote!==p.work);
export const input=z.object({version:z.number().int().nonnegative(),profile}).strict();
