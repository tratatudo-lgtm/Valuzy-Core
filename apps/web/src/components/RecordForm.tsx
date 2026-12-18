import { apiRequest } from '../lib/api';
import { useEffect,useState,type FormEvent } from 'react';
import { fields,labels,type Section,type Row } from '../lib/records';

export function RecordForm({section,row,save,cancel,busy}:{
  section:Section;row?:Row;save:(data:Record<string,string>)=>void;cancel:()=>void;busy:boolean
}){
  const defaults:Record<string,string>={country:'PT',kind:'company',unit:''};
  const [values,set]=useState<Record<string,string>>(()=>Object.fromEntries(
    fields[section].map(([key])=>[key,row?.[key]??defaults[key]??''])
  ));
  const [units,setUnits]=useState<string[]>([]);
  const [warning,warn]=useState(false);
  useEffect(()=>{
    if(section!=='inventory')return;
    let active=true;
    apiRequest<{units:string[]}>('/records/inventory/units').then(({units})=>{
      if(active)setUnits(units.length?units:['UNI','M']);
    }).catch(()=>{if(active){warn(true);setUnits(['UNI','M']);}});
    return ()=>{active=false;};
  },[section]);
  function submit(e:FormEvent){e.preventDefault();save(values);}
  return <form className="client-form" onSubmit={submit}>
    <h3>{row?'Editar':'Novo'} {labels[section]}</h3>
    {section==='inventory'&&<p className="muted small">Cada gravação regista uma contagem datada. Indique os valores totais da existência, em euros.</p>}
    {warning&&<p role="status">Unidades da empresa indisponíveis. Pode escrever a unidade manualmente.</p>}
    <div className="client-fields">
      {fields[section].map(([key,label,maxLength,required])=>{
        const update=(v:string)=>set(prev=>({...prev,[key]:v}));
        const value=values[key];
        const decimal=['quantity','pcm','pcu','discount_pct'].includes(key);
        return <label className={'field '+(['notes','address','product','name'].includes(key)?'client-wide':'')} key={key}>
          {label}{required?' *':''}
          {key==='notes'?<textarea rows={4} maxLength={maxLength} value={value} onChange={e=>update(e.target.value)}/>:
          key==='kind'?<select value={value} onChange={e=>update(e.target.value)}>
            <option value="company">Empresa</option><option value="person">Particular</option>
          </select>:<input type={key==='as_of'?'date':key==='email'?'email':key==='phone'?'tel':'text'}
            inputMode={decimal?'decimal':undefined} value={value} maxLength={maxLength} required={required}
            placeholder={key==='unit'?'Escolha ou escreva a unidade':undefined}
            list={key==='unit'?'units':key==='payment_terms'?'terms':undefined}
            onChange={e=>update(e.target.value)}/>}
        </label>;
      })}
    </div>
    <datalist id="units">{units.map(v=><option key={v} value={v}/>)}</datalist>
    <datalist id="terms">{['Pronto pagamento','30 Dias','60 Dias','75 Dias','90 Dias'].map(v=><option key={v} value={v}/>)}</datalist>
    <div className="client-actions">
      <button className="button primary" disabled={busy}>{section==='inventory'?'Guardar contagem':'Guardar ficha'}</button>
      <button type="button" className="button users-secondary" disabled={busy} onClick={cancel}>Cancelar</button>
    </div>
  </form>;
}
