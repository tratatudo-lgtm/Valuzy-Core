import {date} from '../lib/quotes';
import type {Detail} from '../lib/work-orders';

export function WorkOrderStock({counts}:{counts:Detail['stock']}){
 if(!counts.length)return null;
 return <section className="card">
  <h3>Stock dos materiais da ordem</h3>
  <p className="muted">Últimas contagens registadas. Não indicam reservas nem stock em tempo real.</p>
  <ul>{counts.map((count,index)=><li key={index}>
   <strong>{count.reference}</strong> · {count.qty.replace('.',',')} {count.unit} · {date(count.asOf)}
  </li>)}</ul>
 </section>;
}
