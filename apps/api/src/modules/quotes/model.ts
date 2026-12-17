import {z} from 'zod';
const line=(n:number)=>z.string().trim().min(1).max(n);
const pct=z.string().trim().regex(/^\d{1,3}([.,]\d{1,2})?$/).refine(v=>Number(v.replace(',','.'))<=100);
export const uuid=z.string().uuid();
const item=z.object({
 kind:z.enum(['material','labour']),item:uuid.nullable(),label:line(650),unit:line(20),
 qty:z.string().trim().regex(/^\d{1,5}([.,]\d{1,3})?$/).refine(v=>Number(v.replace(',','.'))>0),
 cost:z.string().trim().regex(/^\d{1,7}([.,]\d{1,2})?$/),
 margin:pct.refine(v=>Number(v.replace(',','.'))<100),discount:pct,vat:pct
}).strict().refine(v=>!v.item||v.kind==='material');
export const proposal=z.object({lines:z.array(item).min(1).max(60),terms:z.string().trim().max(2000)}).strict();
export const saveInput=proposal.extend({revision:z.number().int().min(0),request_version:z.number().int().positive()});
export const decision=z.object({revision:z.number().int().positive(),decision:z.enum(['accepted','declined']),
 evidence:line(1000).min(5)}).strict();
export type Proposal=z.infer<typeof proposal>;
export type Save=z.infer<typeof saveInput>;
export type Decision=z.infer<typeof decision>;
