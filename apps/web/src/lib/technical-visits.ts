import {apiRequest} from './api';

export const reportFields=[['observations','Observações técnicas'],['measurements','Medições'],
 ['materials','Materiais necessários'],['outcome','Resultado da visita']] as const;
export type TechnicalReport=Record<(typeof reportFields)[number][0],string>;
export type TechnicalVisit={id:string;date:string;time:string;minutes:number;
 status:'scheduled'|'done'|'cancelled';started:boolean;version:number;site:string;contact:string;
 client:string;report_version:number}&Record<keyof TechnicalReport,string|null>;
export const visitLabels={scheduled:'Marcada',done:'Concluída',cancelled:'Cancelada'};
export const visitSchedule=(v:Pick<TechnicalVisit,'date'|'time'|'minutes'|'status'>)=>
 `${v.date.split('-').reverse().join('/')} · ${v.time} (Lisboa) · ${v.minutes} min · ${visitLabels[v.status]}`;
export const technicalVisitPath=(id:string)=>'/staff/technical-visits/'+id;
export const loadTechnicalVisit=(id:string,signal:AbortSignal)=>apiRequest<TechnicalVisit>('/technical-visits/'+id,{signal});
export const dayLisbon=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Lisbon'}).format(new Date());
type VisitSummary=Pick<TechnicalVisit,'id'|'date'|'time'|'minutes'|'status'|'site'|'client'>;
export const listTechnicalVisits=(from:string,page:number,signal:AbortSignal)=>apiRequest<{rows:VisitSummary[];more:boolean}>(
 '/technical-visits?'+new URLSearchParams({from,page:String(page)}),{signal});
export const saveTechnicalVisit=(visit:TechnicalVisit,values:TechnicalReport,finish:boolean)=>
 apiRequest<{saved:boolean}>('/technical-visits/'+visit.id,{method:'PUT',body:JSON.stringify({...values,
  version:visit.version,reportVersion:visit.report_version,finish})});
