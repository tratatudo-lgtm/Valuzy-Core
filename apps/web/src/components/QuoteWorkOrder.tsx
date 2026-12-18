import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {apiRequest} from '../lib/api';
import {createOrder,orderCode,orderPath} from '../lib/work-orders';

export function QuoteWorkOrder({requestId,revision,canCreate}:{requestId:string;revision:number;canCreate:boolean}){
 const [lookup,setLookup]=useState<{id:string}|null>();
 const [error,setError]=useState('');
 const [busy,setBusy]=useState(false);
 const [retry,setRetry]=useState(0);
 useEffect(()=>{
  let active=true;
  apiRequest<{id:string}|null>(`/work-orders/source/${requestId}/${revision}`)
   .then(result=>{if(active)setLookup(result);})
   .catch(e=>{if(active)setError(e instanceof Error?e.message:'Não foi possível consultar a ordem.');});
  return ()=>{active=false;};
 },[requestId,revision,retry]);
 async function create(){
  setBusy(true);setError('');
  try{setLookup(await createOrder(requestId,revision));}
  catch(e){setError(e instanceof Error?e.message:'Não foi possível criar a ordem.');}
  finally{setBusy(false);}
 }
 return <div className="client-actions">
  {lookup&&<Link to={orderPath(lookup.id)}>Abrir ordem de trabalho {orderCode(lookup.id)}</Link>}
  {lookup===null&&canCreate&&<button type="button" className="button primary" disabled={busy} onClick={()=>void create()}>
   {busy?'A criar…':'Criar ordem de trabalho'}</button>}
  {lookup===null&&!canCreate&&<p>Ainda não foi aberta uma ordem para esta versão.</p>}
  {lookup===undefined&&!error&&<p>A consultar ordem de trabalho…</p>}
  {error&&<p role="alert">{error}</p>}
  {lookup===undefined&&error&&<button type="button" className="button users-secondary" onClick={()=>{setError('');setRetry(n=>n+1);}}>Tentar novamente</button>}
 </div>;
}
