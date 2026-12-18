import {z} from 'zod';

export const id=z.string().uuid();
export const filters=z.strictObject({from:z.string().date(),page:z.coerce.number().int().min(1).max(10000).default(1)});
const text=z.string().trim().max(2000);
export const report=z.strictObject({
 version:z.number().int().min(1).max(2147483647),reportVersion:z.number().int().min(0).max(2147483647),
 observations:text,measurements:text,materials:text,outcome:text,finish:z.boolean()
}).refine(v=>!v.finish||v.outcome.length>0,{path:['outcome']});
export type Report=z.infer<typeof report>;
