import {Link} from 'react-router-dom';
import '../styles/work-orders.css';
import {date,money} from '../lib/quotes';
import {orderCode,quoteReference,statusLabels,type Detail} from '../lib/work-orders';

export function WorkOrderSummary({order,canOpenQuote}:{order:Detail;canOpenQuote:boolean}){
 const {pricing}=order;
 return <>
  <section className="card work-order-summary">
   <h2>{orderCode(order.id)}</h2>
   <p><strong>Estado:</strong> {statusLabels[order.status]}</p>
   <p><strong>Responsável:</strong> {order.technician_name??'Por atribuir'}</p>
   <p><strong>Cliente:</strong> {order.client_name??'Nome indisponível na versão aprovada'}</p>
   <p><strong>Local:</strong> {order.site}</p>
   <p><strong>Pedido:</strong> {order.request_id.slice(0,8).toUpperCase()} · V{order.request_version}</p>
   <p><strong>Orçamento:</strong> {canOpenQuote?<Link to={'/staff/quotes/'+order.request_id}>{quoteReference(order)}</Link>:quoteReference(order)}
    {' · Aprovado a '+date(order.approved_at)}</p>
  </section>
  <section className="card">
   <h3>Valores da versão aprovada</h3>
   <p>Base: {money(pricing.baseCents)} · IVA: {money(pricing.taxCents)} · <strong>Total: {money(pricing.totalCents)}</strong></p>
   <ul className="work-order-lines">
    {order.lines.map((line,i)=><li className="client-card" key={i}>
     <strong>{line.label}</strong>{line.reference&&<> · {line.reference}</>}<br/>
     {line.qty} {line.unit} · {money(line.unitPriceCents)}/unidade · Desconto {line.discount}% · IVA {line.vat}%<br/>
     Base: {money(line.netCents)} · IVA: {money(line.taxCents)} · Total: {money(line.totalCents)}
    </li>)}
   </ul>
  </section>
 </>;
}
