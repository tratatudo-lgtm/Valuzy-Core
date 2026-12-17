import { useState,type FormEvent } from 'react';
import { formData,origins,type ClientInput,type ClientRow } from '../lib/clients';

export function ClientForm({row,busy,onSave,onCancel}:{row?:ClientRow;busy:boolean;onSave:(data:ClientInput)=>Promise<void>;onCancel:()=>void}){
  const [data,setData]=useState(formData(row));
  function set<K extends keyof ClientInput>(key:K,value:ClientInput[K]){setData(p=>({...p,[key]:value}));}
  function submit(e:FormEvent){e.preventDefault();void onSave(data);}
  return <form className="client-form" onSubmit={submit}>
    <h3>{row?'Editar ficha':'Novo cliente'}</h3>
    <div className="client-fields">
      <label className="field">Número de cliente
        <input maxLength={32} value={data.clientNumber} onChange={e=>set('clientNumber',e.target.value)}/>
      </label>
      <label className="field client-wide">Nome / denominação<input required minLength={2} maxLength={160} value={data.name} onChange={e=>set('name',e.target.value)}/></label>
      <label className="field">Tipo<select value={data.kind} onChange={e=>set('kind',e.target.value as ClientInput['kind'])}><option value="person">Particular</option><option value="company">Empresa</option></select></label>
      <label className="field">NIF / identificação fiscal<input maxLength={32} value={data.nif} onChange={e=>set('nif',e.target.value)} /></label>
      <label className="field">Email<input type="email" maxLength={254} value={data.email} onChange={e=>set('email',e.target.value)}/></label>
      <label className="field">Telefone<input type="tel" maxLength={40} value={data.phone} onChange={e=>set('phone',e.target.value)}/></label>
      <label className="field client-wide">Morada<input maxLength={200} value={data.address} onChange={e=>set('address',e.target.value)}/></label>
      <label className="field">Localidade<input maxLength={100} value={data.city} onChange={e=>set('city',e.target.value)}/></label>
      <label className="field">Código postal<input maxLength={20} value={data.postalCode} onChange={e=>set('postalCode',e.target.value)}/></label>
      <label className="field">Localidade postal
        <input maxLength={100} value={data.postalCity} onChange={e=>set('postalCity',e.target.value)}/>
      </label>
      <label className="field">Zona
        <input maxLength={100} value={data.zone} onChange={e=>set('zone',e.target.value)}/>
      </label>
      <label className="field">País (código ISO, PT / ES)<input required minLength={2} maxLength={2} pattern="[A-Za-z]{2}" value={data.country} onChange={e=>set('country',e.target.value.toUpperCase())}/></label>
      <label className="field">Origem<select value={data.origin} onChange={e=>set('origin',e.target.value as ClientInput['origin'])}>{Object.entries(origins).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></label>
      <label className="field">Condição de pagamento
        <input list="client-terms" maxLength={80} value={data.paymentTerms} onChange={e=>set('paymentTerms',e.target.value)}/>
      </label>
      <datalist id="client-terms">
        {['Pronto pagamento','30 Dias','60 Dias','75 Dias','90 Dias'].map(v=><option key={v} value={v}/>)}
      </datalist>
      <label className="field">Desconto (%)
        <input inputMode="decimal" placeholder="Ex. 2,50" value={data.discount}
          pattern="(100([.,]0{1,2})?|[0-9]{1,2}([.,][0-9]{1,2})?)"
          title="De 0 a 100, com até duas casas decimais" onChange={e=>set('discount',e.target.value)}/>
      </label>
      <label className="field client-wide">Observações (opcional)
        <textarea rows={4} maxLength={4000} value={data.notes} onChange={e=>set('notes',e.target.value)}/>
      </label>
    </div>
    <div className="client-actions"><button className="button primary" disabled={busy} type="submit">{busy?'A guardar…':'Guardar ficha'}</button><button className="button users-secondary" disabled={busy} type="button" onClick={onCancel}>Cancelar</button></div>
  </form>;
}
