import {useEffect,useState} from 'react';
import {apiRequest} from '../lib/api';
import type {ClientRow} from '../lib/clients';
import {stages,type RequestFields,type RequestRow} from '../lib/requests';

type Props={row?:RequestRow;busy:boolean;cancel:()=>void;save:(id:string,data:RequestFields)=>void};
export function RequestForm({row,busy,cancel,save}:Props){
 const [team,setTeam]=useState<{name:string;id:string}[]>([]);
 const [q,query]=useState('');
 const [matches,show]=useState<ClientRow[]|null>(null);
 const [client,choose]=useState<ClientRow|null>(null);
 const [error,fail]=useState('');
 const [contact,phone]=useState(row?.contact??'');
 const [site,address]=useState(row?.site??'');
 const [stage,change]=useState(row?.stage??'new');
 useEffect(()=>{
  let active=true;
  apiRequest<typeof team>('/requests/team').then(r=>{if(active)setTeam(r);})
    .catch(()=>{if(active)fail('Não foi possível carregar os responsáveis.');});
  return ()=>{active=false;};
 },[]);
 useEffect(()=>{
  if(row||client||!q.trim())return;
  let active=true;
  const timer=setTimeout(()=>{
   const params=new URLSearchParams({q:q.trim(),page:'1',status:'active'});
   apiRequest<{clients:ClientRow[]}>('/clients?'+params).then(r=>{if(active)show(r.clients);})
    .catch(()=>{if(active)fail('Não foi possível pesquisar clientes.');});
  },350);
  return ()=>{active=false;clearTimeout(timer);};
 },[q,client,row]);
 function pick(c:ClientRow){
  choose(c);phone(c.phone||c.email||'');
  address([c.address,c.city,c.postalCode,c.postalCity].filter(Boolean).join(', '));
 }
 const id=row?.client_id??client?.id;
 return <form className="client-form" onSubmit={e=>{
  e.preventDefault();if(!id||busy)return;
  const data=new FormData(e.currentTarget);
  const read=(k:string)=>String(data.get(k)??'').trim();
  save(id,{contact,site,stage,assignee:read('assignee'),description:read('description'),
   notes:read('notes'),next_step:read('next_step'),visit_date:read('date')||null});
 }}>
  <h3>{row?'Atualizar pedido':'Novo pedido'}</h3>
  {error&&<p role="alert">{error}</p>}
  {id?<p><strong>{row?.client_name??client?.name??'Cliente associado'}</strong> {client&&
   <button type="button" className="button users-secondary" onClick={()=>{choose(null);query('');show(null);}}>Trocar cliente</button>}</p>:
   <div><label className="field">Procurar cliente ativo
    <input maxLength={120} value={q} placeholder="Nome, número ou contacto" onChange={e=>{query(e.target.value);show(null);}}/></label>
    {matches?.map(c=><button type="button" className="button users-secondary" key={c.id} onClick={()=>pick(c)}>
     {[c.clientNumber,c.name,c.city,c.phone].filter(Boolean).join(' · ')}</button>)}
    {matches?.length===0&&<p>Sem resultados. Verifique a pesquisa ou crie a ficha em Clientes.</p>}
   </div>}
  <div className="client-fields" style={id?undefined:{display:"none"}}>
   <label className="field">Contacto para a intervenção<input required maxLength={160} value={contact} onChange={e=>phone(e.target.value)}/></label>
   <label className="field">Local da intervenção<input required maxLength={300} value={site} onChange={e=>address(e.target.value)}/></label>
   <p className="muted small client-wide">Estas alterações aplicam-se apenas ao pedido.</p>
   <label className="field client-wide">Descrição<textarea required rows={4} maxLength={3000} name="description" defaultValue={row?.description}/></label>
   <label className="field">Responsável<select required name="assignee" key={team.length} defaultValue={row?.assignee??''}>
    <option value="">Escolher responsável</option>
    {team.map(u=><option key={u.id} value={u.id}>{u.name}</option>)}</select></label>
   <label className="field">Estado<select value={stage} onChange={e=>change(e.target.value as RequestFields['stage'])}>
    {Object.entries(stages).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></label>
   {stage==='visit'&&<label className="field">Data proposta (sem marcação automática)
    <input type="date" name="date" defaultValue={row?.visit_date??''}/></label>}
   <label className="field">{stage==='cancelled'?'Motivo do cancelamento':'Próximo passo'}
    <input required name="next_step" maxLength={300} key={String(stage==='cancelled')} defaultValue={(row?.stage==='cancelled')===(stage==='cancelled')?row?.next_step:''}/></label>
   <label className="field client-wide">Observações internas<textarea rows={3} name="notes" maxLength={4000} defaultValue={row?.notes}/></label>
  </div>
  <div className="client-actions">
   <button className="button primary" disabled={!id||busy||!team.length}>Guardar pedido</button>
   <button type="button" className="button users-secondary" disabled={busy} onClick={cancel}>Cancelar</button>
  </div>
 </form>;
}
