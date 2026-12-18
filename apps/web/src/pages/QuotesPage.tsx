import {useEffect,useState} from 'react';
import {Link,useParams} from 'react-router-dom';
import {apiRequest} from '../lib/api';
import type {PermissionsData} from '../lib/permissions';
import {state,money,post,date,type Detail,type Summary} from '../lib/quotes';
import {QuoteForm} from '../components/QuoteForm';
import {QuoteSheet} from '../components/QuoteSheet';

export function QuotesPage(){
 const {id}=useParams();
 const [page,go]=useState(1);
 const [list,show]=useState<{rows:Summary[];more:boolean}|null>(null);
 const [data,load]=useState<Detail|null>(null);
 const [rights,allow]=useState<PermissionsData|null>(null);
 const [error,fail]=useState('');
 const [edit,form]=useState(false);
 const [index,select]=useState(0);
 const [refresh,update]=useState(0);
 const [busy,working]=useState(false);
 useEffect(()=>{
  let active=true;fail('');load(null);show(null);form(false);select(0);
  async function fetchData(){
   try{
    if(!id){
     const result=await apiRequest<{rows:Summary[];more:boolean}>('/quotes?page='+page);
     if(active)show(result);return;
    }
    const [d,a]=await Promise.all([apiRequest<Detail>('/quotes/'+id),apiRequest<PermissionsData>('/permissions/me')]);
    if(active){load(d);allow(a);}
   }catch(e){if(active)fail(e instanceof Error?e.message:'Orçamentos indisponíveis.');}
  }
  void fetchData();return ()=>{active=false;};
 },[id,page,refresh]);
 const access=(module:string)=>rights?.permissions.find(p=>p.module===module);
 const perm=access('quotes');
 const v=data?.versions[index];
 const current=data?.request.stage==='quote';
 const accepted=data?.versions[0]?.decision==='accepted';
 const changed=v&&v.request_version!==data?.request.version;
 return <div className="dashboard">
  <section className="card">
   {id?<Link to="/staff/quotes">Todos os orçamentos</Link>:<p>Para começar, abra um <Link to="/staff/requests">pedido</Link> em «Preparar orçamento».</p>}
   {error&&<p role="alert">{error}</p>}
   {list&&!id&&<>
    {!list.rows.length&&<p>Ainda não há orçamentos.</p>}
    {list.rows.map(r=><p className="client-card" key={r.request_id}>
     <Link to={'/staff/quotes/'+r.request_id}>{r.reference} · V{r.revision} · {r.client}</Link><br/>
     {state(r.decision)} · {money(r.total)}
    </p>)}
    <div className="client-actions">
     <button className="button users-secondary" disabled={page===1} onClick={()=>go(page-1)}>Anterior</button>
     <span>Página {page}</span>
     <button className="button users-secondary" disabled={!list.more} onClick={()=>go(page+1)}>Seguinte</button>
    </div>
   </>}
   {id&&data&&!edit&&<>
    <h3>Pedido {id.slice(0,8).toUpperCase()} · {data.request.client}</h3>
    {!data.request.company?.name&&<p>Confirme a identificação da empresa nas configurações antes de entregar o orçamento.</p>}
    {!v&&<p>Ainda sem versões guardadas.</p>}
    {!current&&<p>O pedido já não está em preparação de orçamento.</p>}
    {current&&!accepted&&(v?perm?.edit:perm?.create)&&
     (access('clients')?.view?<button disabled={busy} className="button primary" onClick={()=>form(true)}>{v?'Nova versão a partir da mais recente':'Criar orçamento'}</button>:
      <p>Precisa de acesso a Clientes para preparar a proposta.</p>)}
    {v&&<label className="field">Histórico de versões<select disabled={busy} value={index} onChange={e=>{select(Number(e.target.value));fail('');}}>
     {data.versions.map((x,i)=><option key={x.revision} value={i}>V{x.revision} · {date(x.created_at)} · {i&&!x.decision?'Substituída':state(x.decision)}</option>)}
    </select></label>}
   </>}
  </section>
  {id&&data&&edit&&<section className="card"><QuoteForm id={id} data={data} inventory={!!access('inventory')?.view}
    saved={()=>update(n=>n+1)} cancel={()=>form(false)}/></section>}
  {id&&v&&!edit&&<section className="card">
   {changed&&<p>O pedido foi alterado depois desta versão.</p>}
   <QuoteSheet version={v}/>
   <p>Informação interna · Custo {money(v.document.costs)} · Margem {money(v.document.base-v.document.costs)}</p>
   {v.decision&&<p>{state(v.decision)} · {date(v.decided_at!)} · {v.evidence}</p>}
   {!index&&!v.decision&&current&&!changed&&perm?.approve&&<form key={v.revision} className="client-form" onSubmit={async e=>{
    e.preventDefault();const fd=new FormData(e.currentTarget);
    if(!window.confirm('Registar a decisão comunicada pelo cliente para a versão '+v.revision+'? A decisão não poderá ser alterada.'))return;
    working(true);fail('');
    try{
     await apiRequest('/quotes/'+id+'/decision',post({revision:v.revision,decision:fd.get('decision'),evidence:fd.get('evidence')}));
     update(n=>n+1);
    }catch(e){fail(e instanceof Error?e.message:'Erro ao registar a decisão.');}
    finally{working(false);}
   }}>
    <label className="field">Resposta recebida do cliente<select name="decision" required defaultValue="">
     <option value="">Escolher resposta</option><option value="accepted">Aceitou</option><option value="declined">Recusou</option>
    </select></label>
    <label className="field">Data, canal e referência do comprovativo<textarea name="evidence" required minLength={5} maxLength={1000}/></label>
    <button disabled={busy} className="button primary">Registar resposta do cliente</button>
   </form>}
  </section>}
 </div>;
}
