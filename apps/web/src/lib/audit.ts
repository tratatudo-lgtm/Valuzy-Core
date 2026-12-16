export const auditLabels={
  login:'Sessão iniciada',logout:'Sessão terminada',user_created:'Conta criada',
  user_status_changed:'Estado da conta alterado',role_changed:'Perfil alterado',
  password_changed:'Palavra-passe alterada',password_recovery_issued:'Código de recuperação criado',
  password_recovered:'Palavra-passe recuperada',permissions_changed:'Permissões alteradas'
} as const;
export type AuditAction=keyof typeof auditLabels;
export type AuditEvent={id:string;action:AuditAction;createdAt:string;actor:string;target:string|null;detail:string|null};
export type AuditPageData={events:AuditEvent[];nextCursor:string|null};

const details:Record<string,string>={active:'Ativo',disabled:'Suspenso',owner:'Proprietário',developer:'Programador',
  admin:'Administrador',commercial:'Comercial',technician:'Técnico',finance:'Financeiro'};
export function auditDetail(value:string|null){return value?details[value]??null:null;}
export function auditDate(value:string){
  return new Intl.DateTimeFormat('pt-PT',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Lisbon'}).format(new Date(value));
}
