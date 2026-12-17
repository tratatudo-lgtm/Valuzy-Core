import { useEffect,useState } from 'react';
import { apiRequest } from '../lib/api';
import { fields,labels,format,type Section,type Row } from '../lib/records';
import { RecordForm } from '../components/RecordForm';
import type { PermissionsData } from '../lib/permissions';

export function RecordsPage({section}:{section:Section}){
  const stock=section==='inventory';
  const base='/records/'+section;
  const [filter,setFilter]=useState({q:'',page:1});
  const [term,setTerm]=useState('');
  const [result,setResult]=useState<{rows:Row[];more:boolean}|null>(null);
  const [access,setAccess]=useState({create:false,edit:false});
  const [form,setForm]=useState<Row|'new'|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [history,setHistory]=useState<{id:string;rows:Row[]}|null>(null);
  useEffect(()=>{
    let active=true;setResult(null);setHistory(null);setError('');
    Promise.all([apiRequest<{rows:Row[];more:boolean}>(base+'/search',{method:'POST',body:JSON.stringify(filter)}),
      apiRequest<PermissionsData>('/permissions/me')]).then(([data,rights])=>{
      if(!active)return;
      setResult(data);
      const p=rights.permissions.find(r=>r.module==='inventory');
      setAccess({create:!stock||!!p?.create,edit:!stock||!!p?.edit});
    }).catch(e=>{if(active)setError(e.message);});
    return()=>{active=false;};
  },[filter,base,stock]);

  async function save(values:Record<string,string>){
    if(!form)return;
    setBusy(true);setError('');setNotice('');
    const edit=form==='new'?undefined:{id:form.id,version:form.version};
    try{
      await apiRequest(base+(edit?'/edit':'/create'),{method:'POST',body:JSON.stringify({fields:values,edit})});
      setNotice(stock?'Contagem registada.':'Ficha guardada.');setForm(null);
      setTerm('');setFilter({q:'',page:1});
    }catch(e){setError(e instanceof Error?e.message:'Erro ao guardar.');}
    finally{setBusy(false);}
  }
  async function show(id:string){
    if(history?.id===id){setHistory(null);return;}
    setBusy(true);setError('');
    try{setHistory({id,rows:await apiRequest<Row[]>(base+'/'+id+'/history')});}
    catch{setError('Não foi possível consultar as contagens.');}
    finally{setBusy(false);}
  }
  return <div className="dashboard">
    <section className="card">
      {error&&<p role="alert" className="form-error">{error}</p>}
      {notice&&<p role="status" className="users-notice">{notice}</p>}
      {form?<RecordForm section={section} row={form==='new'?undefined:form} busy={busy} save={save} cancel={()=>{setForm(null);setError('');}}/>:
      <form className="client-filters" onSubmit={e=>{e.preventDefault();setFilter({q:term,page:1});}}>
        <label className="field">{stock?'Referência, produto ou localização':'Número, nome, NIF ou contacto'}
          <input maxLength={160} value={term} onChange={e=>setTerm(e.target.value)}/></label>
        <button className="button users-secondary" disabled={busy}>Pesquisar</button>
        {result&&access.create&&<button type="button" className="button primary" onClick={()=>{setForm('new');setNotice('');}}>Novo {labels[section]}</button>}
      </form>}
    </section>
    {!form&&result&&<section className="card">
      {!result.rows.length&&<p className="muted">Sem registos para apresentar.</p>}
      {result.rows.map(row=><details key={row.id} className="client-card">
        <summary style={{cursor:'pointer'}}>{stock?row.reference:row.supplier_number} · {stock?row.product:row.name}
          {stock&&<strong> · {format('quantity',row.quantity)} {row.unit}</strong>}</summary>
        <dl className="client-info">{fields[section].map(([key,label])=>
          <div style={{display:'contents'}} key={key}><dt>{label}</dt><dd style={{whiteSpace:'pre-wrap'}}>{format(key,row[key])}</dd></div>)}</dl>
        <div className="client-actions">
          {access.edit&&<button className="button users-secondary" disabled={busy} onClick={()=>{setForm(row);setNotice('');window.scrollTo(0,0);}}>{stock?'Editar / registar contagem':'Editar'}</button>}
          {stock&&<button className="button users-secondary" disabled={busy} onClick={()=>void show(row.id)}>Histórico de contagens</button>}
        </div>
        {history?.id===row.id&&<ol>{history.rows.map((h,i)=><li className="client-card" key={i}>
          <strong>{format('as_of',h.as_of)} · {format('quantity',h.quantity)} {h.unit}</strong>
          <p>PCM {format('pcm',h.pcm)} € · PCU {format('pcu',h.pcu)} €</p>
          <p>{h.location}</p><p>{h.notes}</p>
        </li>)}</ol>}
      </details>)}
      <div className="client-actions">
        <button className="button users-secondary" disabled={busy||filter.page===1} onClick={()=>setFilter({...filter,page:filter.page-1})}>Anterior</button>
        <span>Página {filter.page}</span>
        <button className="button users-secondary" disabled={busy||!result.more} onClick={()=>setFilter({...filter,page:filter.page+1})}>Seguinte</button>
      </div>
    </section>}
  </div>;
}
