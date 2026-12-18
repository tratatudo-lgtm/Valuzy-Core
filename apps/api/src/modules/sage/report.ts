import {readFile} from 'node:fs/promises';
import {z} from 'zod';
import {archiveFile} from './source';

const reportSchema=z.strictObject({date:z.iso.date(),inventory:z.strictObject({
 pcmCents:z.int().nonnegative(),pcuCents:z.int().nonnegative(),
 pcmDifferenceCents:z.int(),pcuDifferenceCents:z.int()
})});

export function parseArchiveReport(json:string){
 return reportSchema.parse(JSON.parse(json));
}

export async function readArchiveReport(kind:'C'|'F'|'I'){
 try{
  const report=parseArchiveReport(await readFile(archiveFile('report.json'),'utf8'));
  return {date:report.date,inventory:kind==='I'?report.inventory:null};
 }catch(error){
  // Mantém a pesquisa dos registos se o ficheiro ainda não foi instalado.
  // Um ficheiro inválido não produz números parciais nem expõe conteúdo nos logs.
  if((error as NodeJS.ErrnoException).code==='ENOENT')return null;
  throw error;
 }
}
