import {createPortal} from 'react-dom';
import {date,dateOnly,money,type Version} from '../lib/quotes';
import './quote-print.css';

function Sheet({version}:{version:Version}){
 const d=version.document;
 return <article style={{overflowWrap:'anywhere'}}>
  <h2>{d.company?.name||'Empresa por identificar'}</h2>
  <p>{[d.company?.nif,d.company?.email,d.company?.phone].filter(Boolean).join(' · ')}</p>
  <h3>Orçamento {d.reference} · V{version.revision}</h3>
  <p>Data da versão: {date(version.created_at)}{d.validUntil&&<> · Válido até: {dateOnly(d.validUntil)}</>}</p>
  <p>Cliente: {d.client}<br/>Local do trabalho: {d.site}</p>
  {d.lines.map((l,i)=><section className="client-card" key={i}>
   <strong>{i+1}. {l.label}</strong>
   <div>{l.qty} {l.unit} × {money(l.unitPrice)} · Desconto {l.discount}% · IVA {l.vat}%</div>
   <div>Sem IVA {money(l.net)} · Com IVA {money(l.total)}</div>
  </section>)}
  <p>Subtotal após descontos {money(d.base)} · IVA {money(d.tax)}</p>
  <h3>Total {money(d.total)}</h3>
  {d.terms&&<section><strong>Condições de pagamento</strong><div style={{whiteSpace:'pre-wrap'}}>{d.terms}</div></section>}
  {d.customerNotes&&<section><strong>Observações</strong><div style={{whiteSpace:'pre-wrap'}}>{d.customerNotes}</div></section>}
  <p>Este orçamento não serve de fatura.</p>
 </article>;
}
export function QuoteSheet({version}:{version:Version}){
 const printable=!!version.document.company?.name&&(!!version.document.validUntil||!!version.decision);
 return <>
  <Sheet version={version}/>
  {printable&&createPortal(<div id="quote-print"><Sheet version={version}/></div>,document.body)}
  {printable?<button className="button users-secondary" onClick={()=>{document.body.classList.add('printing-quote');try{window.print();}finally{document.body.classList.remove('printing-quote');}}}>Imprimir ou guardar PDF para o cliente</button>:<p>Preencha a identificação da empresa e a validade para preparar o PDF comercial.</p>}
 </>;
}
