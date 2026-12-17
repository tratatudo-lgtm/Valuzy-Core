import {z} from 'zod';
const line=(max:number)=>z.string().trim().min(1).max(max);
export const uuid=z.string().uuid();
export const filters=z.object({
 q:z.string().trim().max(120),page:z.number().int().min(1).max(10000)
}).strict();
export const fields=z.object({
 contact:line(160),site:line(300),description:line(3000),notes:z.string().trim().max(4000),
 assignee:uuid,stage:z.enum(['new','visit','quote','cancelled']),
 next_step:line(300),visit_date:z.string().date().nullable()
}).strict().refine(v=>v.stage==='visit'||v.visit_date===null);
export const create=z.object({client_id:uuid,fields}).strict();
export const edit=z.object({version:z.number().int().positive().max(2147483646),fields}).strict();
