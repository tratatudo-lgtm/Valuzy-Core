import {apiRequest} from './api';

export const reportFields=[['observations','Observações técnicas'],['measurements','Medições'],
 ['materials','Materiais necessários'],['outcome','Resultado da visita']] as const;
export type TechnicalReport=Record<(typeof reportFields)[number][0],string>;
export type TechnicalVisit={id:string;date:string;time:string;minutes:number;
 status:'scheduled'|'done'|'cancelled';started:boolean;version:number;site:string;contact:string;
 client:string;report_version:number}&Record<keyof TechnicalReport,string|null>;
export const visitLabels={scheduled:'Marcada',done:'Concluída',cancelled:'Cancelada'};
export const visitSchedule=(v:TechnicalVisit)=>
 `${v.date.split('-').reverse().join('/')} · ${v.time} (Lisboa) · ${v.minutes} min · ${visitLabels[v.status]}`;
export const technicalVisitPath=(id:string)=>'/staff/technical-visits/'+id;
export const loadTechnicalVisit=(id:string)=>apiRequest<TechnicalVisit>('/technical-visits/'+id);
export const dayLisbon=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Lisbon'}).format(new Date());
export const listTechnicalVisits=(from:string,page:number)=>apiRequest<{rows:TechnicalVisit[];more:boolean}>(
 '/technical-visits?'+new URLSearchParams({from,page:String(page)}));
export const saveTechnicalVisit=(visit:TechnicalVisit,values:TechnicalReport,finish:boolean)=>
 apiRequest<{saved:boolean}>('/technical-visits/'+visit.id,{method:'PUT',body:JSON.stringify({...values,
  version:visit.version,reportVersion:visit.report_version,finish})});
