import {useCallback,useEffect,useRef,useState} from 'react';
import {ApiError} from './api';

export const isVisitDenied=(error:unknown)=>error instanceof ApiError&&[401,403,404].includes(error.status);
type State<T>={data:T|null;error:string;checking:boolean};

export function useRevalidatedVisit<T>(load:(signal:AbortSignal)=>Promise<T>){
 const [state,setState]=useState<State<T>>({data:null,error:'',checking:true});
 const pending=useRef<AbortController|null>(null);
 const clear=useCallback((error:unknown)=>{
  pending.current?.abort();pending.current=null;
  setState({data:null,error:error instanceof Error?error.message:'Não foi possível carregar os dados.',checking:false});
 },[]);
 const refresh=useCallback(()=>{
  pending.current?.abort();
  const request=new AbortController();pending.current=request;
  setState(previous=>({...previous,error:'',checking:true}));
  void load(request.signal).then(data=>{
   if(request.signal.aborted)return;
   pending.current=null;
   setState({data,error:'',checking:false});
  }).catch(error=>{if(!request.signal.aborted)clear(error);});
 },[clear,load]);
 useEffect(()=>{
  refresh();
  const whenVisible=()=>{if(document.visibilityState==='visible')refresh();};
  const whenRestored=(event:PageTransitionEvent)=>{if(event.persisted)whenVisible();};
  window.addEventListener('focus',whenVisible);
  window.addEventListener('pageshow',whenRestored);
  document.addEventListener('visibilitychange',whenVisible);
  return ()=>{
   pending.current?.abort();pending.current=null;
   window.removeEventListener('focus',whenVisible);
   window.removeEventListener('pageshow',whenRestored);
   document.removeEventListener('visibilitychange',whenVisible);
  };
 },[refresh]);
 return {...state,refresh,clear};
}
