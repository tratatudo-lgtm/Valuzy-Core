import {useState} from 'react';
import {apiRequest} from '../lib/api';
import {TechnicalReportDetails} from './TechnicalReportDetails';
import {date,marginPercent,money,post,type Detail,type Price,type Line} from '../lib/quotes';

type Item={id:string;reference:string;unit:string;product:string};
type Props={data:Detail;id:string;inventory:boolean;saved:()=>void;cancel:()=>void};
const numbers=[['qty','Quantidade'],['cost','Custo unitário (€)'],['discount','Desconto (%)'],['vat','IVA (%)']] as const;
const kinds={material:'Material',labour:'Mão de obra',service:'Serviço',travel:'Deslocação'};
export function QuoteForm({data,id,inventory,saved,cancel}:Props){
 const {request,versions:[last]}=data;
 const [lines,set]=useState<Line[]>(()=>last?.document.lines.map(({kind,item,label,unit,qty,cost,margin,pricingMode,discount,vat})=>
  ({kind,item,label,unit,qty,cost,margin,pricingMode,discount,vat}))??[]);
 const [terms,notes]=useState(last?.document.terms??'');
 const [validUntil,setValidity]=useState(last?.document.validUntil??'');
 const [customerNotes,setCustomerNotes]=useState(last?.document.customerNotes??'');
 const [internalNotes,setInternalNotes]=useState(last?.document.internalNotes??'');
 const [q,type]=useState('');
 const [matches,show]=useState<Item[]|null>(null);
 const [price,preview]=useState<Price|null>(null);
 const [busy,working]=useState(false);
 const [error,fail]=useState('');
 function change(next:Line[]){set(next);preview(null);fail('');}
 function add(kind:Line['kind'],item?:Item){
  change([...lines,{kind,item:item?.id??null,label:item?item.reference+' · '+item.product:kind==='material'?'':kinds[kind],
   unit:item?.unit??(kind==='labour'?'h':'UNI'),qty:'1',cost:'',margin:'0',pricingMode:'margin',
   discount:request.discount_pct??'0',vat:''}]);show(null);type('');
 }
 async function run(action:'search'|'preview'|'save'){
  working(true);fail('');
  try{
   if(action==='search')show((await apiRequest<{rows:Item[]}>('/records/inventory/search',post({q,page:1}))).rows);
   const proposal={lines,terms,validUntil:validUntil||null,customerNotes,internalNotes};
   if(action==='preview')preview(await apiRequest<Price>('/quotes/preview',post(proposal)));
   if(action==='save'&&price){
    await apiRequest('/quotes/'+id,post({...proposal,revision:last?.revision??0,request_version:request.version}));
    saved();
   }
  }catch(e){fail(e instanceof Error?e.message:'Erro ao preparar o orçamento.');}
  finally{working(false);}
 }
 return <form className="client-form quote-form" onSubmit={e=>{e.preventDefault();void run('preview');}}>
  <h3>{request.client} · Versão {(last?.revision??0)+1}</h3>
  <p>{request.site}</p>
  {data.visits.length>0&&<details><summary>Resultados das visitas · uso interno</summary>
   {data.visits.map((v,i)=><div key={i}><p>{date(v.starts_at)} · {v.result}</p>
    {v.technical_report&&<TechnicalReportDetails report={v.technical_report}/>}
   </div>)}
  </details>}
  <p className="muted small">A margem incide sobre o preço de venda; o acréscimo incide sobre o custo. Indique o custo unitário em cada linha. Os totais de existências do Sage não são custos unitários.</p>
  <fieldset disabled={busy} className="quote-fields">
  <datalist id="rates">{request.company?.rates?.map(r=><option key={r} value={r.replace('.',',')}/>)}</datalist>
  {lines.map((l,i)=>{
   const update=(v:Partial<Line>)=>change(lines.map((x,j)=>i===j?{...x,...v}:x));
   return <section className="client-card" key={i}>
    <strong>{i+1} · {kinds[l.kind]}</strong>
    <div className="client-fields">
     <label className="field client-wide">Descrição<input required maxLength={650} value={l.label} onChange={e=>update({label:e.target.value})}/></label>
     <label className="field">Unidade<input required readOnly={!!l.item} maxLength={20} value={l.unit} onChange={e=>update({unit:e.target.value})}/></label>
     {numbers.map(([k,label])=><label className="field" key={k}>{label}
      <input inputMode="decimal" list={k==='vat'?'rates':undefined} value={l[k]} required onChange={e=>update({[k]:e.target.value})}/></label>)}
     <label className="field">Método de preço<select value={l.pricingMode??'margin'}
      onChange={e=>update({pricingMode:e.target.value==='markup'?'markup':'margin'})}>
       <option value="margin">Margem sobre a venda</option><option value="markup">Acréscimo sobre o custo</option>
     </select></label>
     <label className="field">{l.pricingMode==='markup'?'Acréscimo (%)':'Margem (%)'}
      <input inputMode="decimal" required value={l.margin} onChange={e=>update({margin:e.target.value})}/>
     </label>
    </div>
    {price&&<p>Venda por unidade {money(price.lines[i].unitPrice)} · Total com IVA {money(price.lines[i].total)}</p>}
    <button className="button users-secondary" type="button" onClick={()=>change(lines.filter((_,j)=>i!==j))}>Remover linha</button>
   </section>;
  })}
  {lines.length<60&&<>
   {inventory&&<div className="client-filters">
    <label className="field">Material do inventário<input maxLength={120} value={q} onChange={e=>{type(e.target.value);show(null);}}/></label>
    <button type="button" className="button users-secondary" onClick={()=>void run('search')}>Pesquisar artigos</button>
    {matches?.map(m=><button type="button" className="button users-secondary" key={m.id} onClick={()=>add('material',m)}>{m.reference} · {m.product}</button>)}
    {matches?.length===0&&<p>Sem artigos encontrados.</p>}
   </div>}
   <div className="client-actions">
    <button type="button" className="button users-secondary" onClick={()=>add('material')}>+ Material manual</button>
    <button type="button" className="button users-secondary" onClick={()=>add('labour')}>+ Mão de obra</button>
    <button type="button" className="button users-secondary" onClick={()=>add('service')}>+ Serviço</button>
    <button type="button" className="button users-secondary" onClick={()=>add('travel')}>+ Deslocação</button>
   </div>
  </>}
  <label className="field">Condições de pagamento, visíveis ao cliente<textarea rows={3} maxLength={2000} value={terms} onChange={e=>{notes(e.target.value);preview(null);}}/></label>
  <label className="field">Válido até<input type="date" value={validUntil} onChange={e=>{setValidity(e.target.value);preview(null);}}/></label>
  <label className="field">Observações para o cliente<textarea rows={3} maxLength={2000} value={customerNotes}
   onChange={e=>{setCustomerNotes(e.target.value);preview(null);}}/></label>
  <label className="field">Observações internas<textarea rows={3} maxLength={2000} value={internalNotes}
   onChange={e=>{setInternalNotes(e.target.value);preview(null);}}/></label>
  {price&&<div role="status">
   <p>Custo {money(price.costs)} · Margem após descontos {money(price.base-price.costs)} ({marginPercent(price.effectiveMargin)})</p>
   <p>Base {money(price.base)} · IVA {money(price.tax)} · <strong>Total {money(price.total)}</strong></p>
   {price.base<price.costs&&<p role="alert">A venda fica abaixo do custo.</p>}
  </div>}
  {error&&<p role="alert">{error}</p>}
  <div className="client-actions">
   {!price?<button className="button primary" disabled={!lines.length}>Calcular orçamento</button>:
    <button className="button primary" type="button" onClick={()=>void run('save')}>Guardar versão</button>}
   <button type="button" className="button users-secondary" onClick={cancel}>Voltar</button>
  </div>
  </fieldset>
 </form>;
}
