export const stages={new:'Recebido',visit:'Preparar visita',quote:'Preparar orçamento',cancelled:'Cancelado'};
export type RequestFields={
 contact:string;site:string;description:string;notes:string;assignee:string;
 stage:keyof typeof stages;next_step:string;visit_date:string|null;
};
export type RequestRow=RequestFields&{
 booked?:string|null;id:string;version:number;client_id:string;client_name:string|null;
 responsible:string;author_name:string;recorded_at:string;
};
export const reference=(row:RequestRow)=>row.id.slice(0,8).toUpperCase();
export const timestamp=(row:RequestRow)=>new Date(row.recorded_at).toLocaleString('pt-PT',{timeZone:'Europe/Lisbon'});
