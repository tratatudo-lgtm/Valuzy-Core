import {useState,type FormEvent} from 'react';
import {reportFields,saveTechnicalVisit,visitSchedule,type TechnicalReport,type TechnicalVisit} from '../lib/technical-visits';
import {isVisitDenied} from '../lib/revalidate-visit';
import {TechnicalReportDetails} from './TechnicalReportDetails';

export function TechnicalVisitCard({visit,canEdit,onSaved,onDenied}:{
 visit:TechnicalVisit;canEdit:boolean;onSaved:(finish:boolean)=>void;onDenied:(error:unknown)=>void
}){
 const [error,fail]=useState('');
 const [busy,working]=useState(false);
 const [outcome,setOutcome]=useState(visit.outcome??'');
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(busy)return;
  const finish=(event.nativeEvent as SubmitEvent).submitter?.getAttribute('value')==='complete';
  if(finish&&!window.confirm('Concluir esta visita? A ficha técnica deixa de ser editável.'))return;
  const data=new FormData(event.currentTarget);
  const values=Object.fromEntries(reportFields.map(([key])=>[key,String(data.get(key)??'')])) as TechnicalReport;
  working(true);fail('');
  try{await saveTechnicalVisit(visit,values,finish);onSaved(finish);}
  catch(e){
   if(isVisitDenied(e))onDenied(e);
   else fail(e instanceof Error?e.message:'Não foi possível guardar a visita.');
  }
  finally{working(false);}
 }
 const editable=canEdit&&visit.status==='scheduled';
 return <article className="card technical-visit">
  <p className="muted">{visitSchedule(visit)}</p>
  <h3>{visit.client}</h3>
  <p><strong>Morada:</strong> {visit.site}</p>
  <p><strong>Contacto:</strong> {visit.contact}</p>
  {editable?<form className="client-form technical-report" onSubmit={submit}>
   <h4>Ficha técnica da visita</h4>
   <p className="muted">Registe apenas informação operacional, sem preços, condições comerciais ou dados de orçamentos.</p>
   <div className="client-fields technical-report-fields">
    {reportFields.map(([key,label])=><label className="field" key={key}>{label}
     {key==='outcome'?<textarea name={key} value={outcome} maxLength={2000} disabled={busy} onChange={e=>setOutcome(e.target.value)}/>
      :<textarea name={key} defaultValue={visit[key]??''} maxLength={2000} disabled={busy}/>}
    </label>)}
   </div>
   {error&&<p role="alert">{error}</p>}
   <div className="client-actions">
    <button className="button users-secondary" type="submit" disabled={busy}>Guardar ficha técnica</button>
    {visit.started&&<button className="button primary" type="submit" value="complete" disabled={busy||!outcome.trim()}>Concluir visita</button>}
   </div>
  </form>:<TechnicalReportDetails report={visit}/>}
 </article>;
}
