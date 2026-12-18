export type Action='view'|'create'|'edit'|'approve';
export type ModulePermission={module:string}&Record<Action,boolean>;
export type PermissionsData={
  catalog:{id:string;label:string;group:string}[];
  permissions:ModulePermission[];
  name?:string;
  grantable?:Record<string,Action[]>;
};
export const actions: {id:Action; label:string}[]=[
  {id:'view',label:'Visualizar'},{id:'create',label:'Criar'},
  {id:'edit',label:'Editar'},{id:'approve',label:'Aprovar'}
];
