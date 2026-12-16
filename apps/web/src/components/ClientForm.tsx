import { useState,type FormEvent } from 'react';
import { formData,origins,type ClientInput,type ClientRow } from '../lib/clients';

export function ClientForm({row,busy,onSave,onCancel}:{row?:ClientRow;busy:boolean;onSave:(data:ClientInput)=>Promise<void>;onCancel:()=>void}){
  const [data,setData]=useState(formData(row));
  function set<K extends keyof ClientInput>(key:K,value:ClientInput[K]){setData(p=>({...p,[key]:value}));}
  function submit(e:FormEvent){e.preventDefault();void onSave(data);}
  return <form className="client-form" onSubmit={submit}>
    <h3>{row?'Editar ficha':'Novo cliente'}</h3>
    <div className="client-fields">
      <label className="field client-wide">Nome / denominação<input required minLength={2} maxLength={160} value={data.name} onChange={e=>set('name',e.target.value)}/></label>
      <label className="field">Tipo<select value={data.kind} onChange={e=>set('kind',e.target.value as ClientInput['kind'])}><option value="person">Particular</option><option value="company">Empresa</option></select></label>
      <label className="field">NIF / identificação fiscal<input maxLength={32} value={data.nif} onChange={e=>set('nif',e.target.value)} /></label>
      <label className="field">Email<input type="email" maxLength={254} value={data.email} onChange={e=>set('email',e.target.value)}/></label>
      <label className="field">Telefone<input type="tel" maxLength={40} value={data.phone} onChange={e=>set('phone',e.target.value)}/></label>
      <label className="field client-wide">Morada<input maxLength={200} value={data.address} onChange={e=>set('address',e.target.value)}/></label>
      <label className="field">Código postal<input maxLength={20} value={data.postalCode} onChange={e=>set('postalCode',e.target.value)}/></label>
      <label className="field">Localidade<input maxLength={100} value={data.city} onChange={e=>set('city',e.target.value)}/></label>
      <label className="field">País (código ISO, PT / ES)<input required minLength={2} maxLength={2} pattern="[A-Za-z]{2}" value={data.country} onChange={e=>set('country',e.target.value.toUpperCase())}/></label>
      <label className="field">Origem<select value={data.origin} onChange={e=>set('origin',e.target.value as ClientInput['origin'])}>{Object.entries(origins).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></label>
    </div>
    <div className="client-actions"><button className="button primary" disabled={busy} type="submit">{busy?'A guardar…':'Guardar ficha'}</button><button className="button users-secondary" disabled={busy} type="button" onClick={onCancel}>Cancelar</button></div>
  </form>;
}
