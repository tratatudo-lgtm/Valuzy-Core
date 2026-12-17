import { useEffect,useState,type FormEvent } from 'react';
import { apiRequest } from '../lib/api';
import { auditLabels,auditDetail,auditDate,type AuditPageData,type AuditEvent } from '../lib/audit';

type Filters={action:string;name:string};

export function AuditPage(){
  const [action,setAction]=useState('');
  const [name,setName]=useState('');
  const [filters,setFilters]=useState<Filters>({action:'',name:''});
  const [events,setEvents]=useState<AuditEvent[]>([]);
  const [cursor,setCursor]=useState<string|null>(null);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(true);

  function url(current:Filters,before?:string){
    const params=new URLSearchParams();
    if(current.action)params.set('action',current.action);
    if(current.name.trim())params.set('name',current.name.trim());
    if(before)params.set('before',before);
    return '/audit?'+params.toString();
  }

  useEffect(()=>{
    let active=true;setBusy(true);setError('');setEvents([]);setCursor(null);
    apiRequest<AuditPageData>(url(filters)).then(result=>{
      if(active){setEvents(result.events);setCursor(result.nextCursor);}
    }).catch(e=>{if(active)setError(e instanceof Error?e.message:'Erro ao consultar auditoria.');})
      .finally(()=>{if(active)setBusy(false);});
    return()=>{active=false;};
  },[filters]);

  async function more(){
    if(!cursor || busy)return;
    setBusy(true);setError('');
    try{
      const data=await apiRequest<AuditPageData>(url(filters,cursor));
      setEvents(previous=>[...previous,...data.events]);setCursor(data.nextCursor);
    }catch(e){setError(e instanceof Error?e.message:'Não foi possível carregar mais registos.');}
    finally{setBusy(false);}
  }
  function apply(e:FormEvent){
    e.preventDefault();setFilters({action,name});
  }
  return <div className="dashboard">
    <section className="card">
      <h3>Histórico de atividade</h3>
      <form className="audit-filters" onSubmit={apply}>
        <label className="field">Evento<select value={action} onChange={e=>setAction(e.target.value)}>
          <option value="">Todos os eventos</option>
          {Object.entries(auditLabels).map(([id,label])=><option key={id} value={id}>{label}</option>)}
        </select></label>
        <label className="field">Nome do registo<input maxLength={120} value={name} onChange={e=>setName(e.target.value)} placeholder="Pesquisar por nome"/></label>
        <button className="button primary" disabled={busy} type="submit">Aplicar filtros</button>
        <button className="button users-secondary" disabled={busy} type="button" onClick={()=>{setAction('');setName('');setFilters({action:'',name:''});}}>Limpar / atualizar</button>
      </form>
      {error&&<p className="form-error" role="alert">{error}</p>}
    </section>
    <section className="card">
      <h3>Registos</h3>
      {!busy&&!events.length&&!error&&<p className="muted">Nenhum registo encontrado.</p>}
      <ul className="audit-list">{events.map(event=><li key={event.id}>
        <div className="audit-event-head"><strong>{auditLabels[event.action]}</strong><time dateTime={event.createdAt}>{auditDate(event.createdAt)}</time></div>
        <span>Por: {event.actor}</span>
        {event.target && event.target!==event.actor&&<span>{event.entity==='quote'?'Orçamento':event.entity==='visit'?'Visita'?'Visita':event.entity==='request'?'Pedido':event.entity==='inventory'?'Artigo':event.entity==='suppliers'?'Fornecedor':event.entity==='client'?'Cliente':'Utilizador'}: {event.target}</span>}
        {auditDetail(event.detail)&&<span>Alteração: {auditDetail(event.detail)}</span>}
      </li>)}</ul>
      {busy&&<p className="muted" role="status">A carregar…</p>}
      {cursor&&<button className="button users-secondary" disabled={busy} onClick={()=>void more()}>Carregar mais</button>}
    </section>
  </div>;
}
