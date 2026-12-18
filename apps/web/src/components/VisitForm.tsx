import {useEffect,useState} from 'react';
import {apiRequest} from '../lib/api';
import type {RequestRow} from '../lib/requests';
import type {TechnicalReport} from '../lib/technical-visits';

export type Visit={
 id:string;version:number;request_id:string;technician:string;responsible:string;
 date:string;time:string;minutes:number;status:'scheduled'|'cancelled'|'done';
 site:string;contact:string;client:string|null;description:string;result:string;started:boolean;
 technical_report:TechnicalReport|null;
};
type Person={id:string;name:string;role:string};
type Props={target:Visit|RequestRow;mode:'schedule'|'cancelled'|'done';close:()=>void;saved:(date:string)=>void};
export const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Lisbon'}).format(new Date());
export function VisitForm({target,mode,close,saved}:Props){
 const [team,setTeam]=useState<Person[]>([]);
 const [busy,working]=useState(false);
 const [error,fail]=useState('');
 const existing='technician' in target;
 const schedule=mode==='schedule';
 useEffect(()=>{
  let active=true;
  if(schedule)apiRequest<Person[]>('/visits/team').then(r=>{if(active)setTeam(r);})
   .catch(()=>{if(active)fail('Não foi possível consultar a equipa.');});
  return ()=>{active=false;};
 },[schedule]);
 const label=schedule?(existing?'Remarcar':'Marcar visita'):mode==='done'?'Concluir visita':'Cancelar visita';
 return <form className="client-form" onSubmit={async e=>{
  e.preventDefault();if(busy)return;
  working(true);fail('');
  const fd=new FormData(e.currentTarget);
  const date=String(fd.get('date')??'');
  const body=schedule?{date,time:fd.get('time'),minutes:Number(fd.get('minutes')),technician:fd.get('technician')}:
    {status:mode,result:fd.get('result')};
  try{
   await apiRequest(existing?'/visits/'+target.id:'/visits',{method:existing?'PUT':'POST',
    body:JSON.stringify(existing?{...body,version:target.version}:{...body,request_id:target.id,request_version:target.version})});
   saved(date);
  }catch(e){fail(e instanceof Error?e.message:'Erro ao guardar a visita.');}
  finally{working(false);}
 }}>
  <h3>{label}</h3>
  {schedule?<div className="client-fields">
   <label className="field">Responsável pela visita
    <select name="technician" required key={team.length} defaultValue={existing?target.technician:''}>
     <option value="">Escolher responsável</option>
     {team.map(u=><option key={u.id} value={u.id}>{u.name} · {u.role==='technician'?'Técnico':u.role==='developer'?'Programador':u.role==='admin'?'Administrador':'Proprietário'}</option>)}
    </select></label>
   <label className="field">Data<input name="date" type="date" min={today()} required defaultValue={existing?target.date:target.visit_date??today()}/></label>
   <label className="field">Início (Lisboa)<input name="time" type="time" required defaultValue={existing?target.time:''}/></label>
   <label className="field">Duração em minutos<input name="minutes" type="number" min={15} max={480} step={15} required defaultValue={existing?target.minutes:60}/></label>
  </div>:<label className="field">{mode==='done'?'Resultado da visita':'Motivo do cancelamento'}
   <textarea name="result" rows={4} maxLength={2000} required/></label>}
  {error&&<p role="alert" className="form-error">{error}</p>}
  <div className="client-actions">
   <button className="button primary" disabled={busy||(schedule&&!team.length)}>{label}</button>
   <button type="button" className="button users-secondary" disabled={busy} onClick={close}>Voltar</button>
  </div>
 </form>;
}
