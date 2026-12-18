import { useEffect,useState,type FormEvent } from 'react';
import { apiRequest } from '../lib/api';
import type { ClientRow,ClientInput } from '../lib/clients';
import type { PermissionsData } from '../lib/permissions';
import { ClientForm } from '../components/ClientForm';
import { ClientCard } from '../components/ClientCard';

type Result={clients:ClientRow[];hasMore:boolean};
type Filters={q:string;status:string;page:number};
export function ClientsPage(){
  const [filters,setFilters]=useState<Filters>({q:'',status:'active',page:1});
  const [q,setQ]=useState('');
  const [status,setStatus]=useState('active');
  const [result,setResult]=useState<Result|null>(null);
  const [permissions,setPermissions]=useState<PermissionsData|null>(null);
  const [form,setForm]=useState<ClientRow|'new'|null>(null);
  const [error,setError]=useState('');const [notice,setNotice]=useState('');
  const [busy,setBusy]=useState(false);const [loading,setLoading]=useState(true);
  const [refresh,setRefresh]=useState(0);
  useEffect(()=>{
    let active=true;setLoading(true);setError('');setResult(null);
    const p=new URLSearchParams({q:filters.q,status:filters.status,page:String(filters.page)});
    Promise.all([apiRequest<Result>('/clients?'+p),apiRequest<PermissionsData>('/permissions/me')])
      .then(([r,a])=>{if(active){setResult(r);setPermissions(a);}})
      .catch(e=>{if(active){setPermissions(null);setForm(null);setError(e instanceof Error?e.message:'Erro ao carregar clientes.');}})
      .finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[filters,refresh]);
  const access=permissions?.permissions.find(p=>p.module==='clients');
  async function save(data:ClientInput){
    setBusy(true);setError('');setNotice('');
    try{
      if(form==='new')await apiRequest('/clients',{method:'POST',body:JSON.stringify(data)});
      else if(form)await apiRequest('/clients/'+form.id,{method:'PUT',body:JSON.stringify({data,version:form.version})});
      setForm(null);setNotice('Ficha guardada.');setRefresh(n=>n+1);
    }catch(e){setError(e instanceof Error?e.message:'Erro ao guardar ficha.');}
    finally{setBusy(false);}
  }
  async function toggle(row:ClientRow){
    const target=row.status==='active'?'archived':'active';
    if(!window.confirm((target==='archived'?'Arquivar ':'Reativar ')+row.name+'?'))return;
    setBusy(true);setError('');setNotice('');
    try{
      await apiRequest('/clients/'+row.id+'/status',{method:'PATCH',body:JSON.stringify({status:target,version:row.version})});
      setForm(null);setNotice('Estado atualizado.');setRefresh(n=>n+1);
    }catch(e){setError(e instanceof Error?e.message:'Erro ao atualizar estado.');}
    finally{setBusy(false);}
  }
  function search(e:FormEvent){e.preventDefault();setForm(null);setNotice('');setFilters({q,status,page:1});}
  return <div className="dashboard">
    <section className="card">
      <div className="card-head users-head"><h3>Carteira de clientes</h3>{access?.create&&<button className="button primary" disabled={busy||loading} onClick={()=>{setForm('new');setError('');setNotice('');}}>Novo cliente</button>}</div>
      <form className="client-filters" onSubmit={search}>
        <label className="field">Pesquisar<input maxLength={120} value={q} onChange={e=>setQ(e.target.value)} placeholder="Número, nome, NIF, zona ou contacto"/></label>
        <label className="field">Estado<select value={status} onChange={e=>setStatus(e.target.value)}><option value="active">Ativos</option><option value="archived">Arquivados</option><option value="all">Todos</option></select></label>
        <button className="button users-secondary" disabled={busy||loading} type="submit">Pesquisar</button>
      </form>
      {error&&<p className="form-error" role="alert">{error}</p>}
      {notice&&<p className="users-notice" role="status">{notice}</p>}
      {form&&<ClientForm key={form==='new'?'new':form.id} row={form==='new'?undefined:form} busy={busy} onSave={save} onCancel={()=>setForm(null)}/>}
    </section>
    <section className="card">
      {loading?<p role="status">A carregar…</p>:result&&<>{!result.clients.length?<p className="muted">Nenhum cliente encontrado.</p>:<ul className="clients-list">{result.clients.map(row=><ClientCard key={row.id} row={row} canEdit={!!access?.edit} busy={busy} onEdit={()=>{setForm(row);setNotice('');window.scrollTo({top:0,behavior:'smooth'});}} onStatus={()=>void toggle(row)}/>)}</ul>}
      <div className="client-actions"><button className="button users-secondary" disabled={busy||filters.page===1} onClick={()=>setFilters(f=>({...f,page:f.page-1}))}>Anterior</button><span className="muted small">Página {filters.page}</span><button className="button users-secondary" disabled={busy||!result.hasMore} onClick={()=>setFilters(f=>({...f,page:f.page+1}))}>Seguinte</button></div></>}
    </section>
  </div>;
}
