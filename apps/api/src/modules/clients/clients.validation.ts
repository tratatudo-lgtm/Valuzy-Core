import { z } from 'zod';

export const ORIGINS=['phone','email','whatsapp','public','referral','other'] as const;
const optionalText=(max:number)=>z.string().trim().max(max).transform(v=>v||null);
const clientFields=z.object({
  clientNumber:optionalText(32),
  postalCity:optionalText(100),
  zone:optionalText(100),
  paymentTerms:optionalText(80),
  notes:optionalText(4000),
  discount:z.string().trim().regex(/^(?:\d{1,3}(?:[.,]\d{1,2})?)?$/)
    .transform(v=>v?v.replace(',','.'):null).refine(v=>v===null||Number(v)<=100),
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
}).strict();
const validNif=(v:{country:string;nif:string|null})=>v.country!=='PT'||!v.nif||/^\d{9}$/.test(v.nif);
const nifMessage={message:'O NIF português deve ter nove dígitos.'};

// Zod 4 defaults skip transforms; prefault preserves the existing empty-to-null mapping.
export const clientInput=clientFields.extend({
  clientNumber:clientFields.shape.clientNumber.prefault(''),
  postalCity:clientFields.shape.postalCity.prefault(''),
  zone:clientFields.shape.zone.prefault(''),
  paymentTerms:clientFields.shape.paymentTerms.prefault(''),
  notes:clientFields.shape.notes.prefault(''),
  discount:clientFields.shape.discount.prefault('')
}).refine(validNif,nifMessage);
export type ClientInput=z.infer<typeof clientInput>;
// Edits still require all fields, without silently filling omitted commercial data.
const completeEdit=clientFields.refine(validNif,nifMessage);
export const clientUpdate=z.object({data:completeEdit,version:z.number().int().positive().max(2147483646)}).strict();
export const clientStatus=z.object({status:z.enum(['active','archived']),version:z.number().int().positive().max(2147483646)}).strict();
export const clientFilters=z.object({
  q:z.string().trim().max(120).optional(),
  status:z.enum(['active','archived','all']).default('active'),
  page:z.coerce.number().int().min(1).max(1000).default(1)
}).strict();
