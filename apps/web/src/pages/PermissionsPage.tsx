import { useEffect,useState } from 'react';
import { Link,useParams } from 'react-router-dom';
import { apiRequest } from '../lib/api';
import { actions,type Action,type PermissionsData,type ModulePermission } from '../lib/permissions';

export function PermissionsPage() {
  const {id}=useParams();
  const [data,setData]=useState<PermissionsData|null>(null);
  const [matrix,setMatrix]=useState<ModulePermission[]>([]);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [busy,setBusy]=useState(false);
  useEffect(()=>{
    let active=true;setData(null);setError('');setNotice('');
    apiRequest<PermissionsData>('/permissions/'+id).then(result=>{
      if(active){setData(result);setMatrix(result.permissions);}
    }).catch(e=>{if(active)setError(e instanceof Error?e.message:'Erro ao carregar permissões.');});
    return()=>{active=false;};
  },[id]);

  function toggle(module:string,action:Action,checked:boolean){
    setNotice('');
    setMatrix(rows=>rows.map(p=>{
      if(p.module!==module)return p;
      if(action==='view'&&!checked)return {...p,view:false,create:false,edit:false,approve:false};
      return {...p,[action]:checked};
    }));
  }
  async function save(){
    if(!data)return;
    setBusy(true);setError('');setNotice('');
    try {
      const result=await apiRequest<{permissions:ModulePermission[]}>('/permissions/'+id,{
        method:'PUT',body:JSON.stringify({permissions:matrix})
      });
      setMatrix(result.permissions);setNotice('Permissões guardadas.');
    }catch(e){setError(e instanceof Error?e.message:'Erro ao guardar.');}
    finally{setBusy(false);}
  }
  return <div className="dashboard">
    <section className="card">
      <Link to="/staff/users" className="users-link">Voltar aos utilizadores</Link>
      <h3>{data?.name ?? 'Permissões individuais'}</h3>
      <p className="muted">Sem autorização de visualização, nenhuma ação é permitida. Os novos funcionários começam sem acesso aos módulos.</p>
      {data?.grantable?.work_orders?.length===2&&<p className="muted">Para Técnico, Agenda dá acesso só às visitas atribuídas. Ordens de trabalho dá acesso só às ordens atribuídas.</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="users-notice" role="status">{notice}</p>}
    </section>
    {!data&&!error&&<p role="status">A carregar…</p>}
    {data && [...new Set(data.catalog.map(m=>m.group))].map(group=><section className="card" key={group}>
      <h3>{group}</h3>
      {data.catalog.filter(m=>m.group===group).map(module=>{
        const row=matrix.find(p=>p.module===module.id);if(!row)return null;
        return <fieldset className="permission-module" key={module.id}>
          <legend>{module.label}</legend>
          <div className="permission-options">{actions.map(a=><label key={a.id}>
            <input type="checkbox" checked={row[a.id]} disabled={busy || (data.grantable!==undefined&&!data.grantable[module.id]?.includes(a.id)) || (a.id!=='view'&&!row.view)} onChange={e=>toggle(module.id,a.id,e.target.checked)}/>{a.label}
          </label>)}</div>
        </fieldset>;
      })}
    </section>)}
    {data && <button className="button primary" disabled={busy} onClick={()=>void save()}>{busy?'A guardar…':'Guardar permissões'}</button>}
  </div>;
}
