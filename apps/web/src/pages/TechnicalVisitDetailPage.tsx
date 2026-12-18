import {useEffect,useState} from 'react';
import {Link,useParams} from 'react-router-dom';
import {TechnicalVisitCard} from '../components/TechnicalVisitCard';
import {apiRequest} from '../lib/api';
import type {PermissionsData} from '../lib/permissions';
import {loadTechnicalVisit,type TechnicalVisit} from '../lib/technical-visits';

type State={visit:TechnicalVisit;canEdit:boolean};
function Detail({id}:{id:string}){
 const [data,setData]=useState<State|null>(null);
 const [revision,refresh]=useState(0);
 const [error,fail]=useState('');
 const [notice,notify]=useState('');
 useEffect(()=>{
  let active=true;setData(null);fail('');
  Promise.all([loadTechnicalVisit(id),apiRequest<PermissionsData>('/permissions/me')])
   .then(([visit,access])=>{if(active)setData({visit,canEdit:access.permissions.some(p=>p.module==='calendar'&&p.edit)});})
   .catch(e=>{if(active)fail(e instanceof Error?e.message:'Não foi possível carregar a visita.');});
  return ()=>{active=false;};
 },[id,revision]);
 return <div className="dashboard">
  <section className="card">
   <Link to="/staff/technical-visits" className="users-link">Voltar às minhas visitas</Link>
   {error&&<p role="alert">{error}</p>}
   {notice&&<p role="status">{notice}</p>}
   {!data&&!error&&<p role="status">A carregar…</p>}
  </section>
  {data&&<TechnicalVisitCard visit={data.visit} canEdit={data.canEdit}
   key={`${data.visit.id}:${data.visit.version}:${data.visit.report_version}`}
   onSaved={finish=>{notify(finish?'Visita concluída.':'Ficha técnica guardada.');refresh(n=>n+1);}}/>}
 </div>;
}
export function TechnicalVisitDetailPage(){
 const {id}=useParams();
 return id?<Detail key={id} id={id}/>:null;
}
