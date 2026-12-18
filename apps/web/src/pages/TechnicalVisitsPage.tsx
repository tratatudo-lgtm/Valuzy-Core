import {useCallback,useState} from 'react';
import {Link} from 'react-router-dom';
import {dayLisbon,listTechnicalVisits,technicalVisitPath,visitSchedule} from '../lib/technical-visits';
import {useRevalidatedVisit} from '../lib/revalidate-visit';
import '../styles/technical-visits.css';

export function TechnicalVisitsPage(){
 const [from,setFrom]=useState(dayLisbon);
 const [page,setPage]=useState(1);
 const load=useCallback((signal:AbortSignal)=>listTechnicalVisits(from,page,signal),[from,page]);
 const {data,error,checking}=useRevalidatedVisit(load);
 return <div className="dashboard">
  <section className="card">
   <h2>As minhas visitas</h2>
   <p>Consulte as suas visitas e registe o levantamento necessário antes do orçamento.</p>
   <label className="field technical-visits-date">A partir de <input type="date" value={from}
    onChange={e=>{if(e.target.value){setFrom(e.target.value);setPage(1);}}}/></label>
   {error&&<p role="alert">{error}</p>}
   {!data&&!error&&<p role="status">A carregar…</p>}
   {data&&!checking&&!data.rows.length&&<p>Não há visitas atribuídas a partir desta data.</p>}
  </section>
  {data?.rows.map(visit=><article className="card technical-visit" key={visit.id}>
   <p className="muted">{visitSchedule(visit)}</p>
   <h3>{visit.client}</h3><p>{visit.site}</p>
   <Link to={technicalVisitPath(visit.id)} className="users-link">Abrir ficha técnica</Link>
  </article>)}
  {data&&(data.more||page>1)&&<div className="client-actions">
   <button className="button users-secondary" disabled={checking||page===1} onClick={()=>setPage(n=>n-1)}>Anterior</button>
   <span>Página {page}</span>
   <button className="button users-secondary" disabled={checking||!data.more} onClick={()=>setPage(n=>n+1)}>Seguinte</button>
  </div>}
 </div>;
}
