import {useEffect,useState} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {apiRequest} from '../lib/api';
import type {PermissionsData} from '../lib/permissions';
import {today,VisitForm,type Visit} from '../components/VisitForm';
import {TechnicalReportDetails} from '../components/TechnicalReportDetails';

const labels={scheduled:'Marcada',done:'Concluída',cancelled:'Cancelada'};
type Result={rows:Visit[];more:boolean};
export function CalendarPage(){
 const [params]=useSearchParams();
 const [filter,set]=useState({from:params.get('from')||today(),page:1});
 const [result,list]=useState<Result|null>(null);
 const [edit,allow]=useState(false);
 const [form,open]=useState<{target:Visit;mode:'schedule'|'cancelled'|'done'}|null>(null);
 const [error,fail]=useState('');
 const [notice,notify]=useState('');
 useEffect(()=>{
  let active=true;list(null);fail('');
  Promise.all([apiRequest<Result>('/visits?from='+encodeURIComponent(filter.from)+'&page='+filter.page),
    apiRequest<PermissionsData>('/permissions/me')]).then(([r,a])=>{
    if(active){list(r);allow(a.permissions.some(p=>p.module==='calendar'&&p.edit));}
   }).catch(()=>{if(active)fail('Agenda indisponível. Verifique a data e o acesso a Agenda e Pedidos.');});
  return ()=>{active=false;};
 },[filter]);
 return <div className="dashboard">
  <section className="card">
   <h3>Visitas técnicas</h3>
   <p>Para marcar uma visita, abra um <Link to="/staff/requests">pedido</Link> em preparação de visita.</p>
   <div className="client-filters">
    <label className="field">A partir de<input type="date" disabled={!!form} value={filter.from}
     onChange={e=>{if(e.target.value){set({from:e.target.value,page:1});notify('');}}}/></label>
    <button className="button users-secondary" disabled={!!form} onClick={()=>set({from:today(),page:1})}>Hoje</button>
   </div>
   {notice&&<p role="status">{notice}</p>}
   {error&&<p role="alert">{error}</p>}
   {result&&!result.rows.length&&<p>Sem visitas a partir da data escolhida.</p>}
  </section>
  {result?.rows.map(v=><section key={v.id} className="card" style={{overflowWrap:'anywhere'}}>
   <small>{v.date.split('-').reverse().join('/')} · {v.time} (Lisboa) · {v.minutes} min · {labels[v.status]}</small>
   <h3>{v.client??'Pedido'} · {v.request_id.slice(0,8).toUpperCase()}</h3>
   <p>{v.responsible} · {v.site}</p><p>{v.contact}</p>
   <p style={{whiteSpace:'pre-wrap'}}>{v.description}</p>
   {v.result&&<p style={{whiteSpace:'pre-wrap'}}>{v.status==='done'?'Resultado':'Motivo'} · {v.result}</p>}
   {v.technical_report&&<details><summary>Ficha técnica da visita</summary><TechnicalReportDetails report={v.technical_report}/></details>}
   {edit&&v.status==='scheduled'&&!form&&<div className="client-actions">
    <button className="button users-secondary" onClick={()=>open({target:v,mode:'schedule'})}>Remarcar</button>
    {v.started&&<button className="button primary" onClick={()=>open({target:v,mode:'done'})}>Concluir</button>}
    <button className="button users-secondary" onClick={()=>open({target:v,mode:'cancelled'})}>Cancelar visita</button>
   </div>}
   {form?.target.id===v.id&&<VisitForm {...form} close={()=>open(null)} saved={date=>{
    open(null);notify('Agenda atualizada.');set(date?{from:date,page:1}:{...filter});window.scrollTo(0,0);
   }}/>}
  </section>)}
  {result&&!form&&<div className="client-actions">
   <button className="button users-secondary" disabled={filter.page===1} onClick={()=>set({...filter,page:filter.page-1})}>Anterior</button>
   <span>Página {filter.page}</span>
   <button className="button users-secondary" disabled={!result.more} onClick={()=>set({...filter,page:filter.page+1})}>Seguinte</button>
  </div>}
 </div>;
}
