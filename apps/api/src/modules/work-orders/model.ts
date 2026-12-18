import {z} from 'zod';

export const id=z.uuid().transform(value=>value.toLowerCase());
export const revision=z.number().int().min(1).max(2147483647);
export const origin=z.strictObject({requestId:id,quoteRevision:revision});
export const page=z.coerce.number().int().min(1).max(10000).default(1);
export const assignment=z.strictObject({technicianId:id,version:revision});
export const progress=z.strictObject({status:z.enum(['in_progress','completed']),version:revision});
export const createOrderInput=origin.extend({operationalNotes:z.string().trim().max(2000).optional()});
export type Origin=z.infer<typeof origin>;
export type CreateOrder=z.infer<typeof createOrderInput>;
export type Assignment=z.infer<typeof assignment>;
export type Progress=z.infer<typeof progress>;
