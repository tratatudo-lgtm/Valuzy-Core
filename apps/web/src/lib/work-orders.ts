import {apiRequest} from './api';

export const statusLabels={pending:'Por atribuir',assigned:'Atribuída',in_progress:'Em execução',completed:'Concluída'} as const;
export type Status=keyof typeof statusLabels;
type OperationalSummary={
 id:string;status:Status;version:number;technician_name:string|null;
 site:string;client_name:string|null;
};
type CommercialSummary=OperationalSummary&{
 request_id:string;request_version:number;quote_revision:number;client_id:string;approved_at:string;
 technician_id:string|null;created_at:string;updated_at:string;reference:string|null;
 pricing:{currency:'EUR';baseCents:number;taxCents:number;totalCents:number};
};
type TechnicalSummary=OperationalSummary&{pricing?:never};
export type Summary=TechnicalSummary|CommercialSummary;
type OperationalLine={label:string;qty:string;unit:string;reference?:string};
type SalesLine=OperationalLine&{unitPriceCents:number;discount:string;vat:string;netCents:number;taxCents:number;totalCents:number};
type StockCount={reference:string;qty:string;unit:string;asOf:string};
export type Detail={contact:string|null;operational_notes:string|null;stock:StockCount[]} & (
 TechnicalSummary&{lines:OperationalLine[]}|CommercialSummary&{lines:SalesLine[]});
export type Assignee={id:string;name:string};

export const orderCode=(id:string)=>'OT-'+id.slice(0,8).toUpperCase();
export const orderPath=(id:string)=>'/staff/work-orders/'+id;
export const quoteReference=(order:CommercialSummary)=>`${order.reference??'Orçamento'} · V${order.quote_revision}`;
export const nextStep=(status:Status)=>status==='assigned'?{status:'in_progress',label:'Iniciar execução'} as const:
 status==='in_progress'?{status:'completed',label:'Concluir ordem'} as const:null;
export const json=(method:string,body:unknown)=>({method,body:JSON.stringify(body)});
export const createOrder=(requestId:string,quoteRevision:number,operationalNotes:string)=>apiRequest<{id:string;created:boolean}>(
 '/work-orders',json('POST',{requestId,quoteRevision,operationalNotes}));
