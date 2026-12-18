import {useEffect,useState} from 'react';
import {apiRequest} from '../lib/api';
import {json,nextStep,type Assignee,type Detail} from '../lib/work-orders';

export function WorkOrderActions({order,canAssign,onChange}:{order:Detail;canAssign:boolean;onChange:()=>void}){
 const [team,setTeam]=useState<Assignee[]|null>(null);
 const [teamError,setTeamError]=useState('');
 const [error,setError]=useState('');
 const [busy,setBusy]=useState(false);
 const [technician,setTechnician]=useState('');
 useEffect(()=>{
  if(!canAssign||order.status==='completed')return;
  let active=true;
  apiRequest<Assignee[]>('/work-orders/team').then(rows=>{if(active)setTeam(rows);})
   .catch(e=>{if(active)setTeamError(e instanceof Error?e.message:'Não foi possível carregar os responsáveis.');});
  return ()=>{active=false;};
 },[canAssign,order.status]);
 async function write(path:string,body:object){
  setBusy(true);setError('');
  try{await apiRequest(`/work-orders/${order.id}/${path}`,json('PATCH',{...body,version:order.version}));onChange();}
  catch(e){setError(e instanceof Error?e.message:'Não foi possível alterar a ordem.');}
  finally{setBusy(false);}
 }
 const next=nextStep(order.status);
 const assigned=order.pricing?order.technician_id:null;
 if(order.status==='completed'||(!next&&!canAssign))return null;
 return <div className="card">
  <h3>Operação</h3>
  {canAssign&&teamError&&<p role="alert">{teamError}</p>}
  {error&&<p role="alert">{error} <button type="button" className="link-button" onClick={onChange}>Atualizar ordem</button></p>}
  {canAssign&&team&&team.some(p=>p.id!==assigned)?<form className="client-form work-order-form" onSubmit={e=>{
   e.preventDefault();if(technician)void write('assignment',{technicianId:technician});
  }}>
   <label className="field">Técnico responsável<select required value={technician} disabled={busy} onChange={e=>setTechnician(e.target.value)}>
    <option value="">Escolher responsável</option>
    {team.filter(p=>p.id!==assigned).map(p=><option value={p.id} key={p.id}>{p.name}</option>)}
   </select></label>
   <button type="submit" className="button primary" disabled={busy||!technician}>{assigned?'Alterar responsável':'Atribuir responsável'}</button>
  </form>:canAssign&&team&&<p>Não há outros responsáveis elegíveis.</p>}
  {next&&<div className="client-actions"><button type="button" className="button users-secondary" disabled={busy} onClick={()=>{
   if(next.status!=='completed'||window.confirm('Concluir esta ordem? O estado não poderá voltar a ser alterado no MVP.'))
    void write('status',{status:next.status});
  }}>{next.label}</button></div>}
 </div>;
}
