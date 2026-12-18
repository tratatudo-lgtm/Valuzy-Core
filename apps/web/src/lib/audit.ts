export const auditLabels={
  login:'Sessão iniciada',logout:'Sessão terminada',user_created:'Conta criada',
  user_status_changed:'Estado da conta alterado',role_changed:'Perfil alterado',
  password_changed:'Palavra-passe alterada',password_recovery_issued:'Código de recuperação criado',
  password_recovered:'Palavra-passe recuperada',permissions_changed:'Permissões alteradas',client_created:'Cliente criado',client_updated:'Ficha de cliente alterada',client_archived:'Cliente arquivado',client_reactivated:'Cliente reativado',
  suppliers_created:'Fornecedor criado',suppliers_updated:'Fornecedor atualizado',
  inventory_created:'Artigo criado',inventory_updated:'Contagem registada'
,quote_created:'Orçamento criado',quote_revised:'Nova versão de orçamento',quote_sent:'Envio de orçamento registado',quote_accepted:'Aceitação registada',quote_declined:'Recusa registada'
 ,visit_created:'Visita marcada',visit_moved:'Visita remarcada',visit_done:'Visita concluída',visit_cancelled:'Visita cancelada',visit_technical_saved:'Ficha técnica da visita guardada'
 ,work_order_created:'Ordem de trabalho criada',work_order_assigned:'Responsável da ordem atribuído',
 work_order_status_changed:'Estado da ordem alterado'
 ,request_created:'Pedido criado',request_updated:'Pedido atualizado',company_updated:'Configurações da empresa atualizadas'
} as const;
export type AuditAction=keyof typeof auditLabels;
export type AuditEvent={id:string;action:AuditAction;entity:string;createdAt:string;actor:string;target:string|null;detail:string|null};
export type AuditPageData={events:AuditEvent[];nextCursor:string|null};

const details:Record<string,string>={active:'Ativo',disabled:'Suspenso',owner:'Proprietário',developer:'Programador',
  admin:'Administrador',commercial:'Comercial',technician:'Técnico',finance:'Financeiro'};
export function auditDetail(value:string|null){return value?details[value]??null:null;}
export function auditDate(value:string){
  return new Intl.DateTimeFormat('pt-PT',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Lisbon'}).format(new Date(value));
}
