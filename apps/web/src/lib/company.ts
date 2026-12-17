export const groups=[
 ['Identificação',['name','Denominação social *',160],['trade','Nome comercial',160],['nif','NIF',32],['country','País (PT, ES, …) *',2]],
 ['Morada e contactos',['address','Morada',200],['postal','Código postal',20],['city','Localidade',100],['phone','Telefone',40],['email','Email',254]],
 ['IVA e unidades',['rates','Taxas de IVA (%)',160],['units','Unidades de medida',1800]],
 ['Séries internas',['quote','Prefixo de orçamento',16],['work','Prefixo de ordem de trabalho',16]],
 ['Observações',['notes','Notas internas',4000]]
] as const;
export type Fields=Record<string,string>;
export type Result={version:number;profile:null|{rates:string[];units:string[];[key:string]:string|string[]}};
export function values(p:Result['profile']):Fields{
 if(!p)return {country:'PT',logo:''};
 return {...p,rates:p.rates.map(v=>v.replace('.',',')).join('; '),units:p.units.join('; ')};
}
export function splitList(v=''){return v.split(';').map(s=>s.trim()).filter(Boolean);}
export async function thumbnail(file:File){
 if(file.size>3000000||!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error();
 const img=await createImageBitmap(file);
 try{
  const c=document.createElement('canvas'),s=Math.min(1,320/img.width,160/img.height);
  c.width=Math.max(1,Math.round(img.width*s));c.height=Math.max(1,Math.round(img.height*s));
  c.getContext('2d')!.drawImage(img,0,0,c.width,c.height);
  const url=c.toDataURL('image/png');
  if(url.length>140000)throw Error();
  return url;
 }finally{img.close();}
}
