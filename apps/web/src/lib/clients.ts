export type ClientInput={
  clientNumber:string;postalCity:string;zone:string;paymentTerms:string;discount:string;notes:string;
  name:string;kind:'person'|'company';nif:string;email:string;phone:string;
  address:string;postalCode:string;city:string;country:string;
  origin:'phone'|'email'|'whatsapp'|'public'|'referral'|'other';
};
export type ClientRow=Omit<ClientInput,'clientNumber'|'postalCity'|'zone'|'paymentTerms'|'discount'|'notes'|'nif'|'email'|'phone'|'address'|'postalCode'|'city'> & {
  nif:string|null;email:string|null;phone:string|null;address:string|null;postalCode:string|null;city:string|null;
  clientNumber:string|null;postalCity:string|null;zone:string|null;
  paymentTerms:string|null;discount:string|null;notes:string|null;
  id:string;status:'active'|'archived';version:number;createdAt:string;
};
export const origins:Record<ClientInput['origin'],string>={phone:'Telefone',email:'Email',whatsapp:'WhatsApp',public:'Site',referral:'Recomendação',other:'Outro'};
export const emptyClient:ClientInput={clientNumber:'',postalCity:'',zone:'',paymentTerms:'',discount:'',notes:'',name:'',kind:'person',nif:'',email:'',phone:'',address:'',postalCode:'',city:'',country:'PT',origin:'other'};
export function formData(row?:ClientRow):ClientInput{
  return row?{
    clientNumber:row.clientNumber??'',postalCity:row.postalCity??'',zone:row.zone??'',
    paymentTerms:row.paymentTerms??'',discount:row.discount?.replace('.',',')??'',notes:row.notes??'',
    name:row.name,kind:row.kind,nif:row.nif??'',email:row.email??'',phone:row.phone??'',address:row.address??'',postalCode:row.postalCode??'',city:row.city??'',country:row.country,origin:row.origin}:{...emptyClient};
}
