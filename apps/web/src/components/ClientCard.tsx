import { origins,type ClientRow } from '../lib/clients';

export function ClientCard({row,canEdit,busy,onEdit,onStatus}:{row:ClientRow;canEdit:boolean;busy:boolean;onEdit:()=>void;onStatus:()=>void}){
  return <li className="client-card">
    <div className="client-card-head"><strong>{row.clientNumber&&row.clientNumber+' · '}{row.name}</strong><span className={'user-status '+(row.status==='active'?'active':'')}>{row.status==='active'?'Ativo':'Arquivado'}</span></div>
    <p className="muted small">{row.kind==='company'?'Empresa':'Particular'} · {origins[row.origin]}</p>
    <dl className="client-info">
      {row.nif&&<><dt>NIF</dt><dd>{row.nif}</dd></>}
      {row.email&&<><dt>Email</dt><dd>{row.email}</dd></>}
      {row.phone&&<><dt>Telefone</dt><dd>{row.phone}</dd></>}
      {row.address&&<><dt>Morada</dt><dd>{row.address}</dd></>}
      {row.city&&<><dt>Localidade</dt><dd>{row.city}</dd></>}
      {(row.postalCode||row.postalCity)&&<><dt>Código postal e localidade</dt><dd>{[row.postalCode,row.postalCity].filter(Boolean).join(' ')}</dd></>}
      <dt>País</dt><dd>{row.country}</dd>
      {row.zone&&<><dt>Zona</dt><dd>{row.zone}</dd></>}
      {row.paymentTerms&&<><dt>Pagamento</dt><dd>{row.paymentTerms}</dd></>}
      {row.discount!=null&&<><dt>Desconto</dt><dd>{Number(row.discount).toLocaleString('pt-PT')}%</dd></>}
    </dl>
    {row.notes&&<details className="client-notes"><summary>Observações</summary><p>{row.notes}</p></details>}
    {canEdit&&<div className="client-actions">
      {row.status==='active'&&<button className="button users-secondary" disabled={busy} onClick={onEdit}>Editar</button>}
      <button className="button users-secondary" disabled={busy} onClick={onStatus}>{row.status==='active'?'Arquivar':'Reativar'}</button>
    </div>}
  </li>;
}
