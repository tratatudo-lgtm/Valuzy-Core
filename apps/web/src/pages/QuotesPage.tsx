import {useEffect,useState} from 'react';
import {Link,useParams} from 'react-router-dom';
import {useAuth} from '../auth';
import {apiRequest} from '../lib/api';
import type {PermissionsData} from '../lib/permissions';
import {state,money,post,date,dateOnly,channels,marginPercent,quoteResponseWindow,type Detail,type Summary} from '../lib/quotes';
import {QuoteForm} from '../components/QuoteForm';
import {QuoteWorkOrder} from '../components/QuoteWorkOrder';
import {QuoteSheet} from '../components/QuoteSheet';

export function QuotesPage(){
 const {id}=useParams();
 const {user}=useAuth();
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
 const responseWindow=v&&data?quoteResponseWindow(v,data.request.today):null;
 async function record(action:'send'|'decision',body:unknown){
  working(true);fail('');
  try{await apiRequest('/quotes/'+id+'/'+action,post(body));update(n=>n+1);}
  catch(e){fail(e instanceof Error?e.message:'Não foi possível registar a alteração.');}
  finally{working(false);}
 }
 return <div className="dashboard quotes-page">
  <section className="card">
   {id?<Link to="/staff/quotes">Todos os orçamentos</Link>:<p>Para começar, abra um <Link to="/staff/requests">pedido</Link> em «Preparar orçamento».</p>}
   {error&&<p role="alert">{error}</p>}
   {list&&!id&&<>
    {!list.rows.length&&<p>Ainda não há orçamentos.</p>}
    {list.rows.map(r=><p className="client-card" key={r.request_id}>
     <Link to={'/staff/quotes/'+r.request_id}>{r.reference} · V{r.revision} · {r.client}</Link><br/>
     {state(r.status)} · {money(r.total)}
    </p>)}
    <div className="client-actions">
     <button className="button users-secondary" disabled={page===1} onClick={()=>go(page-1)}>Anterior</button>
     <span>Página {page}</span>
     <button className="button users-secondary" disabled={!list.more} onClick={()=>go(page+1)}>Seguinte</button>
    </div>
   </>}
   {id&&data&&!edit&&<>
    <h3>Pedido {id.slice(0,8).toUpperCase()} · {data.request.client}</h3>
    {!data.request.company_ready&&<p>Preencha nome, NIF e pelo menos um contacto válido na ficha da empresa antes de entregar o orçamento.</p>}
    {!v&&<p>Ainda sem versões guardadas.</p>}
    {!current&&<p>O pedido já não está em preparação de orçamento.</p>}
    {current&&!accepted&&(v?perm?.edit:perm?.create)&&
     (access('clients')?.view?<button disabled={busy} className="button primary" onClick={()=>form(true)}>{v?'Nova versão a partir da mais recente':'Criar orçamento'}</button>:
      <p>Precisa de acesso a Clientes para preparar a proposta.</p>)}
    {v&&<label className="field">Histórico de versões<select disabled={busy} value={index} onChange={e=>{select(Number(e.target.value));fail('');}}>
     {data.versions.map((x,i)=><option key={x.revision} value={i}>V{x.revision} · {date(x.created_at)} · {state(x.status)}</option>)}
    </select></label>}
   </>}
  </section>
  {id&&data&&edit&&<section className="card"><QuoteForm id={id} data={data} inventory={!!access('inventory')?.view}
    saved={()=>update(n=>n+1)} cancel={()=>form(false)}/></section>}
  {id&&v&&!edit&&<section className="card">
   {changed&&<p>O pedido foi alterado depois desta versão.</p>}
   <QuoteSheet version={v}/>
   <p>Informação interna · Custo {money(v.document.costs)} · Margem após descontos {money(v.document.base-v.document.costs)}
    {v.document.effectiveMargin!==undefined&&<> ({marginPercent(v.document.effectiveMargin)})</>}</p>
   {v.document.internalNotes&&<p style={{whiteSpace:'pre-wrap'}}>Observações internas: {v.document.internalNotes}</p>}
   <p>Estado: {state(v.status)}{v.sent_date&&<> · Enviado a {dateOnly(v.sent_date)}</>}
    {v.sent_at&&<> · Registo de envio a {date(v.sent_at)}</>}</p>
   {v.decision&&<div>
    <p>Resposta: {v.response_date?dateOnly(v.response_date):'Data de resposta não registada'}
     {v.response_channel&&<> · {channels[v.response_channel as keyof typeof channels]}</>}</p>
    <p>Registo: {v.decided_at&&date(v.decided_at)}{v.decided_by_name&&<> · {v.decided_by_name}</>} · {v.evidence}</p>
   </div>}
   {v.decision==='accepted'&&user&&user.role!=='technician'&&access('work_orders')?.view&&<QuoteWorkOrder key={id+'-'+v.revision}
    requestId={id} revision={v.revision} canCreate={!!access('work_orders')?.create}/>}
   {!index&&v.status==='draft'&&current&&!changed&&perm?.edit&&(
    v.document.validUntil&&v.company_ready?<form key={'send-'+v.revision} className="client-form quote-form" onSubmit={async e=>{
     e.preventDefault();const fd=new FormData(e.currentTarget);
     if(window.confirm('Confirma que já enviou esta versão ao cliente? A aplicação não envia o orçamento.'))
      await record('send',{revision:v.revision,sentDate:fd.get('sentDate')});
    }}>
     <label className="field">Data em que enviou o orçamento<input name="sentDate" type="date" required
      min={v.created_date} max={data?.request.today}/></label>
     <button className="button users-secondary" disabled={busy}>Registar envio já efetuado</button>
    </form>:<p>Crie uma versão com nome, NIF, contacto válido e validade antes de registar o envio.</p>)}
   {!index&&responseWindow&&current&&!changed&&perm?.approve&&<form key={v.revision} className="client-form quote-form" onSubmit={async e=>{
    e.preventDefault();const fd=new FormData(e.currentTarget);
    if(!window.confirm('Registar a decisão comunicada pelo cliente para a versão '+v.revision+'? A decisão não poderá ser alterada.'))return;
    await record('decision',{revision:v.revision,decision:fd.get('decision'),evidence:fd.get('evidence'),
     channel:fd.get('channel'),responseDate:fd.get('responseDate')});
   }}>
    {responseWindow.late&&<p>O prazo terminou em {dateOnly(responseWindow.latest)}. Só registe respostas comunicadas até essa data, com referência ao comprovativo.</p>}
    <label className="field">Resposta recebida do cliente<select name="decision" required defaultValue="">
     <option value="">Escolher resposta</option><option value="accepted">Aceitou</option><option value="declined">Recusou</option>
    </select></label>
    <label className="field">Data em que o cliente respondeu<input name="responseDate" type="date" required min={responseWindow.earliest} max={responseWindow.latest}/></label>
    <label className="field">Canal<select name="channel" required defaultValue="">
     <option value="">Escolher canal</option>
     {Object.entries(channels).map(([k,label])=><option key={k} value={k}>{label}</option>)}
    </select></label>
    <label className="field">Referência do comprovativo<textarea name="evidence" required minLength={5} maxLength={1000}/></label>
    <button disabled={busy} className="button primary">Registar resposta do cliente</button>
   </form>}
  </section>}
 </div>;
}
