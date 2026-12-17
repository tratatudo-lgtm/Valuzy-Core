import {createPortal} from 'react-dom';
import {date,money,type Version} from '../lib/quotes';
import './quote-print.css';

function Sheet({version}:{version:Version}){
 const d=version.document;
 return <article style={{overflowWrap:'anywhere'}}>
  <h2>{d.company?.name||'Valuzy'}</h2>
  <p>{[d.company?.nif,d.company?.email,d.company?.phone].filter(Boolean).join(' · ')}</p>
  <h3>Orçamento {d.reference} · V{version.revision}</h3>
  <p>{date(version.created_at)} · {d.client}</p>
  <p>{d.site}</p>
  {d.lines.map((l,i)=><section className="client-card" key={i}>
   <strong>{i+1}. {l.label}</strong>
   <div>{l.qty} {l.unit} × {money(l.unitPrice)} · Desconto {l.discount}% · IVA {l.vat}%</div>
   <div>Sem IVA {money(l.net)} · Com IVA {money(l.total)}</div>
  </section>)}
  <p>Subtotal após descontos {money(d.base)} · IVA {money(d.tax)}</p>
  <h3>Total {money(d.total)}</h3>
  <p style={{whiteSpace:'pre-wrap'}}>{d.terms}</p>
  <p>Este orçamento não serve de fatura.</p>
 </article>;
}
export function QuoteSheet({version}:{version:Version}){
 return <>
  <Sheet version={version}/>
  {createPortal(<div id="quote-print"><style>{`@media print {body > *:not(#quote-print){display:none!important}}`}</style><Sheet version={version}/></div>,document.body)}
  <button className="button users-secondary" onClick={()=>{document.body.classList.add('printing-quote');try{window.print();}finally{document.body.classList.remove('printing-quote');}}}>Imprimir ou guardar PDF para o cliente</button>
 </>;
}
