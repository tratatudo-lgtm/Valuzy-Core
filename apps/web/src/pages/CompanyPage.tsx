import {useEffect,useState,type FormEvent} from 'react';
import {Navigate} from 'react-router-dom';
import {useAuth} from '../auth';
import {apiRequest} from '../lib/api';
import {groups,values,splitList,thumbnail,type Fields,type Result} from '../lib/company';

export function CompanyPage(){
 const role=useAuth().user?.role??'';
 const edit=['admin','owner'].includes(role);
 const allowed=edit||role==='developer';
 const [fields,set]=useState<Fields>({});
 const [version,versionSet]=useState(-1);
 const [busy,working]=useState(false);
 const [error,fail]=useState('');
 const [saved,ok]=useState(false);
 useEffect(()=>{
  let active=true;
  if(allowed)apiRequest<Result>('/company').then(r=>{
   if(active){set(values(r.profile));versionSet(r.version);}
  }).catch(()=>{if(active)fail('Não foi possível carregar a ficha.');});
  return ()=>{active=false;};
 },[allowed]);
 function update(key:string,value:string){
  set(old=>({...old,[key]:value}));ok(false);fail('');
 }
 async function upload(file:File){
  working(true);ok(false);
  try{update('logo',await thumbnail(file));}
  catch{fail('Escolha uma imagem PNG, JPG ou WebP até 3 MB com menos detalhe.');}
  finally{working(false);}
 }
 async function save(e:FormEvent<HTMLFormElement>){
  e.preventDefault();
  if(!edit||busy)return;
  working(true);fail('');ok(false);
  const profile={...Object.fromEntries(groups.flatMap(([, ...items])=>items.map(([k])=>[k,fields[k]??'']))),
    logo:fields.logo,rates:splitList(fields.rates),units:splitList(fields.units)};
  try{
   const r=await apiRequest<Result>('/company',{method:'POST',body:JSON.stringify({profile,version})});
   versionSet(r.version);set(values(r.profile));ok(true);
  }catch(e){fail(e instanceof Error?e.message:'Erro ao guardar.');}
  finally{working(false);}
 }
 if(!allowed)return <Navigate to="/staff" replace/>;
 if(version<0)return <p role="status">{error||'A carregar a ficha…'}</p>;
 const locked=busy||!edit;
 return <form className="client-form" onSubmit={save}>
  <section className="card">
   <h3>Ficha da empresa</h3>
   {!edit&&<p>Consulta de programador. A administração pode preencher e alterar esta ficha.</p>}
   {!version&&<p className="muted">Ainda sem configurações guardadas.</p>}
   {fields.logo&&<img style={{maxWidth:'100%'}} src={fields.logo} alt="Logótipo da empresa"/>}
   {edit&&<label className="field">Logótipo até 3 MB
    <input type="file" disabled={busy} accept="image/png,image/jpeg,image/webp" onChange={e=>{
     const file=e.target.files?.[0];e.target.value='';if(file)void upload(file);
    }}/></label>}
   {edit&&fields.logo&&<button type="button" className="button users-secondary" disabled={busy} onClick={()=>update('logo','')}>Remover logótipo</button>}
  </section>
  {groups.map(([title,...items])=><section className="card" key={title}>
   <h3>{title}</h3>
   {title==='IVA e unidades'&&<p>Separe os valores com ponto e vírgula. Pode usar vírgula nos decimais.</p>}
   {title==='Séries internas'&&<p>Use prefixos diferentes. A gravação não emite documentos nem atribui números.</p>}
   <div className="client-fields">{items.map(([k,label,maxLength])=>
    <label key={k} className="field">{label}
     {k==='notes'?<textarea rows={4} disabled={locked} maxLength={maxLength} value={fields[k]??''} onChange={e=>update(k,e.target.value)}/>:
      <input type={k==='email'?'email':'text'} disabled={locked} required={k==='name'||k==='country'} maxLength={maxLength}
       value={fields[k]??''} onChange={e=>update(k,e.target.value)}/>}
    </label>)}</div>
  </section>)}
  {error&&<p className="form-error" role="alert">{error}</p>}
  {saved&&<p role="status">Configurações guardadas.</p>}
  {edit&&<button className="button primary" disabled={busy}>Guardar configurações</button>}
 </form>;
}
