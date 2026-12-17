import {Link,useNavigate} from 'react-router-dom';
import {VisitForm} from '../components/VisitForm';
import {useEffect,useState} from 'react';
import {apiRequest} from '../lib/api';
import type {PermissionsData} from '../lib/permissions';
import {stages,reference,timestamp,type RequestFields,type RequestRow} from '../lib/requests';
import {RequestForm} from '../components/RequestForm';

function Info({r}:{r:RequestRow}){
 return <div style={{overflowWrap:'anywhere',whiteSpace:'pre-wrap'}}>
  <p>{r.description}</p><p>{r.site} · {r.contact}</p>
  <p><strong>{stages[r.stage]}</strong> · {r.responsible}</p>
  {r.booked&&<p><Link to={'/staff/calendar?from='+r.booked.slice(0,10)}>Visita marcada · {r.booked.slice(0,10).split('-').reverse().join('/')} às {r.booked.slice(11)}</Link></p>}
  {!r.booked&&r.visit_date&&<p>Visita proposta para {r.visit_date.split('-').reverse().join('/')}</p>}
  <p>{r.stage==='cancelled'?'Motivo':'Próximo passo'} · {r.next_step}</p>
  {r.notes&&<p>Observações · {r.notes}</p>}
  <small>Versão {r.version} · {r.author_name} · {timestamp(r)}</small>
 </div>;
}
type Result={rows:RequestRow[];more:boolean};
export function RequestsPage(){
 const navigate=useNavigate();
 const [booking,book]=useState('');
 const [filter,search]=useState({page:1,q:''});
 const [q,type]=useState('');
 const [access,rights]=useState<PermissionsData|null>(null);
 const [result,list]=useState<Result|null>(null);
 const [form,open]=useState<RequestRow|'new'|null>(null);
 const [history,show]=useState<RequestRow[]>([]);
 const [busy,working]=useState(false);
 const [error,fail]=useState('');
 const [notice,notify]=useState('');
 useEffect(()=>{
  let active=true;list(null);show([]);fail('');
  Promise.all([apiRequest<Result>('/requests/search',{method:'POST',body:JSON.stringify(filter)}),
   apiRequest<PermissionsData>('/permissions/me')]).then(([r,a])=>{if(active){list(r);rights(a);}})
   .catch(()=>{if(active)fail('Não foi possível consultar os pedidos. Verifique as permissões.');});
  return ()=>{active=false;};
 },[filter]);
 const calendar=access?.permissions.find(p=>p.module==='calendar');
 const perm=access?.permissions.find(p=>p.module==='requests');
 const clients=access?.permissions.some(p=>p.module==='clients'&&p.view);
 async function save(client_id:string,fields:RequestFields){
  if(!form)return;
  working(true);fail('');
  try{
   const create=form==='new';
   await apiRequest(create?'/requests':'/requests/'+form.id,{method:create?'POST':'PUT',
    body:JSON.stringify(create?{client_id,fields}:{version:form.version,fields})});
   open(null);notify('Pedido guardado.');type('');search({q:'',page:1});
  }catch(e){fail(e instanceof Error?e.message:'Erro ao guardar.');}
  finally{working(false);}
 }
 async function versions(id:string){
  if(history[0]?.id===id){show([]);return;}
  working(true);fail('');
  try{show(await apiRequest<RequestRow[]>('/requests/'+id+'/history'));}
  catch{fail('Histórico indisponível.');}finally{working(false);}
 }
 return <div className="dashboard"><section className="card">
  {notice&&<p role="status">{notice}</p>}
  {!form&&<form className="client-filters" onSubmit={e=>{e.preventDefault();notify('');search({q,page:1});}}>
   <label className="field">Pesquisar pedidos<input placeholder="Referência, cliente, local ou responsável" maxLength={120} value={q} onChange={e=>type(e.target.value)}/></label>
   <button className="button users-secondary" disabled={busy}>Pesquisar</button>
   {result&&perm?.create&&(clients?<button type="button" className="button primary" onClick={()=>{open('new');notify('');fail('');}}>Novo pedido</button>:
    <p>Para criar pedidos precisa de consultar clientes.</p>)}
  </form>}
  {form&&<RequestForm row={form==='new'?undefined:form} busy={busy} save={save} cancel={()=>{open(null);search({...filter});}}/>}
  {error&&<p role="alert" className="form-error">{error}</p>}
 </section>
 {!form&&result&&<section className="card">
  {!result.rows.length&&<p>Sem pedidos para apresentar.</p>}
  {result.rows.map(r=><details className="client-card" key={r.id}>
   <summary style={{cursor:'pointer'}}>{reference(r)} · {r.client_name??'Cliente associado'} · {stages[r.stage]}</summary>
   <Info r={r}/>
   {r.stage==='quote'&&access?.permissions.some(p=>p.module==='quotes'&&p.view)&&
    <Link className="button primary" to={'/staff/quotes/'+r.id}>Abrir orçamento</Link>}
   <div className="client-actions">
    {r.stage==='visit'&&!r.booked&&calendar?.create&&<button className="button primary" disabled={busy} onClick={()=>book(r.id)}>Marcar visita</button>}
    {!r.booked&&perm?.edit&&<button className="button users-secondary" disabled={busy} onClick={()=>{open(r);notify('');fail('');window.scrollTo(0,0);}}>Editar</button>}
    <button className="button users-secondary" disabled={busy} onClick={()=>void versions(r.id)}>Histórico</button>
   </div>
   {booking===r.id&&<VisitForm target={r} mode="schedule" close={()=>book('')} saved={date=>navigate('/staff/calendar?from='+date)}/>}
   {history[0]?.id===r.id&&<ol>{history.map(h=><li key={h.version}><Info r={h}/></li>)}</ol>}
  </details>)}
  <div className="client-actions">
   <button className="button users-secondary" disabled={busy||filter.page===1} onClick={()=>search({...filter,page:filter.page-1})}>Anterior</button>
   <span>Página {filter.page}</span>
   <button className="button users-secondary" disabled={busy||!result.more} onClick={()=>search({...filter,page:filter.page+1})}>Seguinte</button>
  </div>
 </section>}</div>;
}
