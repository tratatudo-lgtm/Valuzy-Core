export type Line={kind:'material'|'labour'|'service'|'travel';item:string|null;label:string;unit:string;qty:string;
 cost:string;margin:string;pricingMode?:'margin'|'markup';discount:string;vat:string};
export type Price={lines:(Line&{unitPrice:number;net:number;tax:number;total:number;reference?:string})[];
 base:number;tax:number;total:number;costs:number;terms:string;
 validUntil?:string|null;customerNotes?:string;internalNotes?:string;effectiveMargin?:string|null};
type Company={name:string;nif:string;country?:string;phone:string;email:string;rates:string[]};
export type Document=Price&{company:Company|null;reference:string;client:string;site:string};
export type QuoteStatus='accepted'|'declined'|'draft'|'sent'|'expired'|'superseded';
export type Version={revision:number;request_version:number;created_at:string;document:Document;
 decision:'accepted'|'declined'|null;evidence:string|null;decided_at:string|null;status:QuoteStatus;
 sent_at:string|null;sent_date:string|null;created_date:string;response_earliest:string|null;company_ready:boolean;decided_by_name:string|null;response_date:string|null;response_channel:string|null};
import type {TechnicalReport} from './technical-visits';

export type Detail={visits:{starts_at:string;result:string;technical_report:TechnicalReport|null}[];request:{today:string;version:number;stage:string;client:string|null;site:string;
 company:Company|null;company_ready:boolean;discount_pct:string|null};versions:Version[]};
export type Summary={request_id:string;revision:number;reference:string;total:number;client:string;status:QuoteStatus};
export const state=(v:QuoteStatus)=>({accepted:'Aprovado',declined:'Rejeitado',draft:'Rascunho',sent:'Enviado',
 expired:'Expirado',superseded:'Substituído'})[v];
export const channels={email:'Email',phone:'Telefone',whatsapp:'WhatsApp',in_person:'Presencial',other:'Outro'} as const;
export const money=(n:number)=>new Intl.NumberFormat('pt-PT',{style:'currency',currency:'EUR'}).format(n/100);
export const date=(s:string)=>new Date(s).toLocaleDateString('pt-PT',{timeZone:'Europe/Lisbon'});
export const post=(body:unknown)=>({method:'POST',body:JSON.stringify(body)});
export const marginPercent=(v?:string|null)=>v==null?'Não aplicável':v.replace('.',',')+'%';
export const dateOnly=(s:string)=>s.split('-').reverse().join('/');

export function quotePrintAccess(v:Pick<Version,'company_ready'|'decision'|'document'>){
 if(v.company_ready&&(v.document.validUntil||v.decision))return 'regular';
 return v.decision==='accepted'?'legacy':'blocked';
}

export function quoteResponseWindow(v:Pick<Version,'status'|'sent_at'|'document'|'response_earliest'|'created_date'>,today:string){
 const validity=v.document.validUntil;
 if(!v.sent_at||!validity||(v.status!=='sent'&&v.status!=='expired'))return null;
 const earliest=v.response_earliest && v.response_earliest>v.created_date?v.response_earliest:v.created_date;
 const latest=validity<today?validity:today;
 return earliest<=latest?{earliest,latest,late:validity<today}:null;
}
