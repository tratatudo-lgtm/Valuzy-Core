import {z} from 'zod';
const line=(n:number)=>z.string().trim().min(1).max(n);
const percent=z.string().trim().regex(/^\d{1,3}([.,]\d{1,2})?$/);
const decimal=(v:string)=>Number(v.replace(',','.'));
const pct=percent.refine(v=>decimal(v)<=100);
export const calendarDate=z.string().regex(/^[1-9]\d{3}-\d{2}-\d{2}$/).refine(v=>{
 const date=new Date(v+'T00:00:00Z');
 return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===v;
});
export const uuid=z.string().uuid().transform(v=>v.toLowerCase());
const item=z.object({
 kind:z.enum(['material','labour','service','travel']),item:uuid.nullable(),label:line(650),unit:line(20),
 qty:z.string().trim().regex(/^\d{1,5}([.,]\d{1,3})?$/).refine(v=>Number(v.replace(',','.'))>0),
 cost:z.string().trim().regex(/^\d{1,7}([.,]\d{1,2})?$/),
 margin:percent,pricingMode:z.enum(['margin','markup']).default('margin'),discount:pct,vat:pct
}).strict().refine(v=>!v.item||v.kind==='material')
 .refine(v=>v.pricingMode==='markup'||decimal(v.margin)<100,{path:['margin']});
export const proposal=z.object({
 lines:z.array(item).min(1).max(60),terms:z.string().trim().max(2000),
 customerNotes:z.string().trim().max(2000).default(''),internalNotes:z.string().trim().max(2000).default(''),
 validUntil:calendarDate.nullable().default(null)
}).strict();
export const saveInput=proposal.extend({revision:z.number().int().min(0),request_version:z.number().int().positive()});
const revision=z.number().int().positive().max(2147483647);
export const send=z.object({revision,sentDate:calendarDate}).strict();
export const decision=z.object({revision,decision:z.enum(['accepted','declined']),
 responseDate:calendarDate,channel:z.enum(['email','phone','whatsapp','in_person','other']),
 evidence:line(1000).min(5)}).strict();
export type Proposal=z.infer<typeof proposal>;
export type Save=z.infer<typeof saveInput>;
export type Decision=z.infer<typeof decision>;
export type Send=z.infer<typeof send>;
