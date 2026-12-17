export type Section='inventory'|'suppliers';
export type Row={id:string;version:number}&Record<string,any>;
export type Field=[string,string,number,boolean?];
const supplierFields:Field[]=[
 ['supplier_number','Número de fornecedor',32,true],['name','Nome / denominação',160,true],
 ['kind','Tipo',10,true],['nif','Contribuinte',32],['phone','Telefone',40],['email','Email',254],
 ['address','Morada',200],['city','Localidade',100],['postal_code','Código postal',20],
 ['postal_city','Localidade postal',100],['zone','Zona',100],['country','País (PT, ES, …)',2,true],
 ['payment_terms','Condição de pagamento',80],['discount_pct','Desconto (%)',6],['notes','Observações',4000]
];
export const balanceFields:Field[]=[
 ['as_of','Data da contagem',10,true],['quantity','Quantidade existente',20,true],
 ['pcm','Valor total PCM (€)',19,true],['pcu','Valor total PCU (€)',19,true]
];
const itemFields:Field[]=[
 ['reference','Referência',128,true],['product','Produto',500,true],
 ['unit','Unidade',20,true],['location','Localização',160],...balanceFields,['notes','Observações',4000]
];
export const fields={suppliers:supplierFields,inventory:itemFields};
export const labels={suppliers:'fornecedor',inventory:'artigo'};
export function format(key:string,value:unknown){
  if(value==null||value==='')return '—';
  if(key==='kind')return value==='company'?'Empresa':'Particular';
  if(key==='as_of')return String(value).split('-').reverse().join('/');
  return ['pcm','pcu','quantity','discount_pct'].includes(key)?String(value).replace('.',','):String(value);
}
