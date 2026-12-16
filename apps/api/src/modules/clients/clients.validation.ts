import { z } from 'zod';

export const ORIGINS=['phone','email','whatsapp','public','referral','other'] as const;
const optionalText=(max:number)=>z.string().trim().max(max).transform(v=>v||null);
export const clientInput=z.object({
  name:z.string().trim().min(2).max(160),
  kind:z.enum(['person','company']),
  nif:z.string().trim().max(32).regex(/^[A-Za-z0-9-]*$/).transform(v=>v.toUpperCase()||null),
  email:z.union([z.literal(''),z.string().trim().email().max(254)]).transform(v=>v.toLowerCase()||null),
  phone:optionalText(40),
  address:optionalText(200),
  postalCode:optionalText(20),
  city:optionalText(100),
  country:z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/),
  origin:z.enum(ORIGINS)
}).strict().refine(v=>v.country!=='PT'||!v.nif||/^\d{9}$/.test(v.nif),{message:'O NIF português deve ter nove dígitos.'});

export type ClientInput=z.infer<typeof clientInput>;
export const clientUpdate=z.object({data:clientInput,version:z.number().int().positive().max(2147483646)}).strict();
export const clientStatus=z.object({status:z.enum(['active','archived']),version:z.number().int().positive().max(2147483646)}).strict();
export const clientFilters=z.object({
  q:z.string().trim().max(120).optional(),
  status:z.enum(['active','archived','all']).default('active'),
  page:z.coerce.number().int().min(1).max(1000).default(1)
}).strict();
