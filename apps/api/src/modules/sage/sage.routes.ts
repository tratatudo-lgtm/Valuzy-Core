import { Router } from 'express';
import { z } from 'zod';
import { requireAuth,requireRole } from '../../middleware/auth';
import { searchArchive } from './archive';

export const sageRouter=Router();
const filters=z.object({
  kind:z.enum(['C','F','I']),q:z.string().trim().max(120),
  page:z.number().int().min(1).max(1000),repeated:z.boolean()
}).strict();

// Keep searches containing tax numbers or contact details out of URL logs.
sageRouter.post('/search',requireAuth,requireRole('developer'),async(req,res)=>{
  res.set('Cache-Control','no-store');
  const input=filters.safeParse(req.body);
  if(!input.success){res.status(400).json({error:{message:'Filtros inválidos.'}});return;}
  try {
    res.json({rows:await searchArchive(input.data)});
  }catch{res.status(500).json({error:{message:'Erro ao consultar o arquivo.'}});}
});
