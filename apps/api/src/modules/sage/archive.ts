import { readFile } from 'node:fs/promises';
import { gunzip } from 'node:zlib';
import { promisify } from 'node:util';
import { archiveFile } from './source';

type Source=[string,number,number,string,Record<string,string>];
export function indexRows(input:Source[]){
  const counts=new Map<string,number>();
  for(const [kind,,,code] of input){
    const key=kind+code;
    counts.set(key,(counts.get(key)??0)+1);
  }
  return input.map(([kind,line_no,source_page,code,fields])=>{
    const search=[code,fields.name,fields.phone,fields.email,fields.tax,fields.zone,
      fields.tax?.replace(/ /g,''),fields.phone?.replace(/ /g,'')].join(' ').toLowerCase();
    return {kind,search,row:{line_no,source_page,code,fields,copies:counts.get(kind+code)!}};
  });
}

let cache:ReturnType<typeof indexRows>|undefined;
export async function searchArchive(input:{kind:string;q:string;page:number;repeated:boolean}){
  if(!cache){
    const gz=await readFile(archiveFile('records.gz'));
    const data=await promisify(gunzip)(gz);
    cache=indexRows(JSON.parse(data.toString('utf8')));
  }
  const q=input.q.toLowerCase();
  const matches=cache.filter(v=>v.kind===input.kind&&(!input.repeated||v.row.copies>1)&&v.search.includes(q));
  const offset=(input.page-1)*25;
  return matches.slice(offset,offset+25).map(v=>({...v.row,total:matches.length}));
}
