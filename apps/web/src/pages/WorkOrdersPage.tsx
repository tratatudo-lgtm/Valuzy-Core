import {useEffect,useState} from 'react';
import {Link,useParams} from 'react-router-dom';
import {WorkOrderActions} from '../components/WorkOrderActions';
import {WorkOrderSummary} from '../components/WorkOrderSummary';
import {apiRequest} from '../lib/api';
import type {PermissionsData} from '../lib/permissions';
import {money} from '../lib/quotes';
import {orderCode,orderPath,quoteReference,statusLabels,type Detail,type Summary} from '../lib/work-orders';

type Listing={rows:Summary[];more:boolean};

function OrderDetail({id}:{id:string}){
 const [data,setData]=useState<{order:Detail;rights:PermissionsData}|null>(null);
 const [error,setError]=useState('');
 const [refresh,setRefresh]=useState(0);
 useEffect(()=>{
  let active=true;
  setData(null);setError('');
  Promise.all([apiRequest<Detail>('/work-orders/'+id),apiRequest<PermissionsData>('/permissions/me')])
   .then(([order,rights])=>{if(active)setData({order,rights});})
   .catch(e=>{if(active)setError(e instanceof Error?e.message:'Ordem de trabalho indisponível.');});
  return ()=>{active=false;};
 },[id,refresh]);
 const perm=(module:string)=>data?.rights.permissions.find(p=>p.module===module);
 const commercialView=!!data?.order.pricing;
 return <div className="dashboard">
  <section className="card"><Link to="/staff/work-orders">Voltar às ordens de trabalho</Link>
   {error&&<p role="alert">{error}</p>}{!error&&!data&&<p role="status">A carregar…</p>}</section>
  {data&&<>
   <WorkOrderSummary order={data.order} canOpenQuote={commercialView&&!!(perm('requests')?.view&&perm('quotes')?.view)}/>
   {perm('work_orders')?.edit&&<WorkOrderActions key={data.order.version} order={data.order} canAssign={commercialView} onChange={()=>setRefresh(n=>n+1)}/>}
  </>}
 </div>;
}
function OrderList(){
 const [data,setData]=useState<Listing|null>(null);
 const [page,setPage]=useState(1);
 const [error,setError]=useState('');
 useEffect(()=>{
  let active=true;setData(null);setError('');
  apiRequest<Listing>('/work-orders?page='+page).then(list=>{if(active)setData(list);})
   .catch(e=>{if(active)setError(e instanceof Error?e.message:'Ordens de trabalho indisponíveis.');});
  return ()=>{active=false;};
 },[page]);
 return <div className="dashboard"><section className="card">
  {error&&<p role="alert">{error}</p>}
  {!error&&!data&&<p role="status">A carregar…</p>}
  {data&&!data.rows.length&&<p>Não há ordens de trabalho disponíveis nesta página.</p>}
  {data?.rows.map(order=><p key={order.id} className="client-card">
   <Link to={orderPath(order.id)}>{orderCode(order.id)}</Link>{order.client_name&&<> · {order.client_name}</>}<br/>
   {quoteReference(order)} · {order.pricing&&<>{money(order.pricing.totalCents)} · </>} {statusLabels[order.status]}
   {order.technician_name&&<> · {order.technician_name}</>}
  </p>)}
  <div className="client-actions">
   <button className="button users-secondary" disabled={page===1||!data} onClick={()=>setPage(n=>n-1)}>Anterior</button>
   <span>Página {page}</span>
   <button className="button users-secondary" disabled={!data?.more} onClick={()=>setPage(n=>n+1)}>Seguinte</button>
  </div>
 </section></div>;
}
export function WorkOrdersPage(){
 const {id}=useParams();
 return id?<OrderDetail key={id} id={id}/>:<OrderList/>;
}
