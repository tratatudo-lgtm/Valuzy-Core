import { useState,useEffect } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../lib/api';
import {money} from '../lib/quotes';
import './sage.css';

const sections={C:'Clientes',F:'Fornecedores',I:'Inventário'};
const labels:Record<string,string>={
  phone:'Telefone',email:'Email',tax:'Contribuinte',address:'Morada',city:'Localidade',
  postal:'Código postal e localidade',zone:'Zona',terms:'Pagamento',discount:'Desconto',
  qty:'Quantidade',unit:'Unidade',location:'Localização',pcm:'Existência PCM (€)',pcu:'Existência PCU (€)'
};
type Row={code:string;fields:Record<string,string>;source_page:number;line_no:number;copies:number;total:number};
type Report={date:string;inventory:{pcmCents:number;pcuCents:number;pcmDifferenceCents:number;pcuDifferenceCents:number}|null};

export function SagePage(){
  const [query,setQuery]=useState({kind:'C',q:'',repeated:false,page:1});
  const [term,setTerm]=useState('');
  const [rows,setRows]=useState<Row[]>([]);
  const [report,setReport]=useState<Report|null>(null);
  const [busy,setBusy]=useState(true);
  const [error,setError]=useState('');
  useEffect(()=>{
    let active=true;
    setBusy(true);setError('');setRows([]);setReport(null);
    apiRequest<{rows:Row[];report:Report|null}>('/sage/search',{method:'POST',body:JSON.stringify(query)})
      .then(data=>{if(active){setRows(data.rows);setReport(data.report??null);}})
      .catch(()=>{if(active)setError('Não foi possível consultar os dados.');})
      .finally(()=>{if(active)setBusy(false);});
    return ()=>{active=false;};
  },[query]);
  const stock=query.kind==='I';
  const totals=stock?report?.inventory:null;
  const total=rows[0]?.total??0;
  return <div className="dashboard sage">
    <section className="card">
      <Link to="/staff/developer">Voltar ao painel</Link>
      <h2>Arquivo histórico{report&&<> · <time dateTime={report.date}>{report.date.split('-').reverse().join('/')}</time></>}</h2>
      <p className="muted">Consulta histórica. Os números e as linhas repetidas seguem a ordem dos relatórios.</p>
      <div className="sage-controls">{Object.entries(sections).map(([kind,label])=>
        <button key={kind} aria-pressed={kind===query.kind} className={'button '+(kind===query.kind?'primary':'users-secondary')}
          onClick={()=>{setTerm('');setQuery({kind,q:'',page:1,repeated:false});}}>{label}</button>)}</div>
      {totals&&<p className="muted small">O relatório indica {money(totals.pcmCents)} em PCM e {money(totals.pcuCents)} em PCU.
        A soma das linhas excede esses valores em {money(totals.pcmDifferenceCents)} e {money(totals.pcuDifferenceCents)}, respetivamente.</p>}
      {stock&&!busy&&!error&&!totals&&<p className="muted small">Totais do relatório indisponíveis.</p>}
      {stock&&<p className="muted small">As contagens do arquivo não representam o stock atual.</p>}
      <form className="sage-controls" onSubmit={e=>{e.preventDefault();setQuery({...query,q:term,page:1});}}>
        <label className="field">{stock?'Referência ou produto':'Número, nome, NIF, zona ou contacto'}
          <input value={term} maxLength={120} onChange={e=>setTerm(e.target.value)}/></label>
        <button className="button primary">Pesquisar</button>
      </form>
      <label><input type="checkbox" checked={query.repeated} onChange={e=>setQuery({...query,repeated:e.target.checked,page:1})}/> Apenas códigos repetidos</label>
    </section>
    <section className="card">
      {busy?<p role="status">A pesquisar…</p>:error?<p role="alert">{error}</p>:<>
        <h3>{total.toLocaleString('pt-PT')} registos</h3>
        {rows.map(r=><details key={query.kind+r.line_no}>
          <summary><b>{r.code}</b> · {r.fields.name}
            {stock&&<strong> · {r.fields.qty} {r.fields.unit}</strong>}
            {r.copies>1&&<em> · {r.copies} ocorrências</em>}</summary>
          <dl>{Object.entries(labels).filter(([k])=>k in r.fields).map(([k,label])=>
            <div key={k}><dt>{label}</dt><dd>{r.fields[k]||'—'}</dd></div>)}</dl>
          <small>Página {r.source_page} do PDF · Registo {r.line_no}</small>
        </details>)}
        <div className="sage-controls">
          <button className="button users-secondary" disabled={query.page===1} onClick={()=>setQuery({...query,page:query.page-1})}>Anterior</button>
          <span>Página {query.page}</span>
          <button className="button users-secondary" disabled={query.page*25>=total} onClick={()=>setQuery({...query,page:query.page+1})}>Seguinte</button>
        </div>
      </>}
    </section>
  </div>;
}
