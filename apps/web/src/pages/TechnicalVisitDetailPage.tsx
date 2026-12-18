import {useCallback,useState} from 'react';
import {Link,useParams} from 'react-router-dom';
import {TechnicalVisitCard} from '../components/TechnicalVisitCard';
import {apiRequest} from '../lib/api';
import type {PermissionsData} from '../lib/permissions';
import {useRevalidatedVisit} from '../lib/revalidate-visit';
import {loadTechnicalVisit} from '../lib/technical-visits';

function Detail({id}:{id:string}){
 const [notice,notify]=useState('');
 const load=useCallback(async(signal:AbortSignal)=>{
  const [visit,access]=await Promise.all([loadTechnicalVisit(id,signal),apiRequest<PermissionsData>('/permissions/me',{signal})]);
  return {visit,canEdit:access.permissions.some(p=>p.module==='calendar'&&p.edit)};
 },[id]);
 const {data,error,checking,refresh,clear}=useRevalidatedVisit(load);
 return <div className="dashboard">
  <section className="card">
   <div className="client-actions">
    <Link to="/staff/technical-visits" className="users-link">Voltar às minhas visitas</Link>
    <button type="button" className="button users-secondary" disabled={checking} onClick={()=>{notify('');refresh();}}>Atualizar ficha</button>
   </div>
   {error&&<p role="alert">{error}</p>}
   {data&&notice&&<p role="status">{notice}</p>}
   {!data&&!error&&<p role="status">A carregar…</p>}
  </section>
  {data&&<TechnicalVisitCard visit={data.visit} canEdit={data.canEdit}
   key={`${data.visit.id}:${data.visit.version}:${data.visit.report_version}`}
   onDenied={error=>{notify('');clear(error);}}
   onSaved={finish=>{notify(finish?'Visita concluída.':'Ficha técnica guardada.');refresh();}}/>}
 </div>;
}
export function TechnicalVisitDetailPage(){
 const {id}=useParams();
 return id?<Detail key={id} id={id}/>:null;
}
