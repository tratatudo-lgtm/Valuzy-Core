import {apiRequest} from './api';

export const statusLabels={pending:'Por atribuir',assigned:'Atribuída',in_progress:'Em execução',completed:'Concluída'} as const;
export type Status=keyof typeof statusLabels;
export type Summary={
 id:string;request_id:string;request_version:number;quote_revision:number;client_id:string;approved_at:string;
 status:Status;version:number;technician_id:string|null;technician_name:string|null;created_at:string;updated_at:string;
 reference:string|null;site:string;client_name:string|null;
 pricing:{currency:'EUR';baseCents:number;taxCents:number;totalCents:number};
};
export type Line={label:string;qty:string;unit:string;reference?:string;unitPriceCents:number;discount:string;
 vat:string;netCents:number;taxCents:number;totalCents:number};
export type Detail=Summary&{lines:Line[]};
export type Assignee={id:string;name:string};

export const orderCode=(id:string)=>'OT-'+id.slice(0,8).toUpperCase();
export const orderPath=(id:string)=>'/staff/work-orders/'+id;
export const quoteReference=(order:Summary)=>`${order.reference??'Orçamento'} · V${order.quote_revision}`;
export const nextStep=(status:Status)=>status==='assigned'?{status:'in_progress',label:'Iniciar execução'} as const:
 status==='in_progress'?{status:'completed',label:'Concluir ordem'} as const:null;
export const json=(method:string,body:unknown)=>({method,body:JSON.stringify(body)});
export const createOrder=(requestId:string,quoteRevision:number)=>apiRequest<{id:string;created:boolean}>(
 '/work-orders',json('POST',{requestId,quoteRevision}));
