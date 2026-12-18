import {z} from 'zod';
export const id=z.string().uuid();
const version=z.number().int().positive();
export const day=z.string().date();
const slot=z.object({
 technician:id,date:day,time:z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
 minutes:z.number().int().min(15).max(480).multipleOf(15)
});
export const create=slot.extend({request_id:id,request_version:version}).strict();
export const change=z.union([
 slot.extend({version}).strict(),
 z.object({version,status:z.enum(['cancelled','done']),result:z.string().trim().min(1).max(2000)}).strict()
]);
export const filters=z.object({from:day,page:z.coerce.number().int().min(1).max(10000)}).strict();
export type Input=z.infer<typeof create>|z.infer<typeof change>;
