import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';
import { UserForm, type UserInput } from '../components/UserForm';

import { roleNames, type ManagedRole } from '../lib/user-management';
type UserRow = { id: string; name: string; email: string; role: ManagedRole; status: 'active' | 'disabled' };
type UserList = { users: UserRow[]; roles: ManagedRole[] };


export function UsersPage() {
  const [data, setData] = useState<UserList | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [recovery, setRecovery] = useState<{name:string;code:string}|null>(null);

  async function load() {
    setError('');
    try { setData(await apiRequest<UserList>('/users')); }
    catch (e) { setError(e instanceof Error ? e.message : 'Erro ao carregar utilizadores.'); }
  }

  useEffect(() => { void load(); }, []);

  async function create(input: UserInput) {
    setBusy(true); setError(''); setNotice('');
    try {
      await apiRequest('/users', { method: 'POST', body: JSON.stringify(input) });
      setShowForm(false);
      await load();
      setNotice('Conta criada com sucesso.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Erro ao criar conta.'); }
    finally { setBusy(false); }
  }

  async function toggle(user: UserRow) {
    const status = user.status === 'active' ? 'disabled' : 'active';
    if (!window.confirm(status === 'disabled' ? 'Suspender o acesso de ' + user.name + '?' : 'Reativar a conta de ' + user.name + '?')) return;
    setBusy(true); setError(''); setNotice('');
    try {
      await apiRequest('/users/' + user.id + '/status', { method: 'PATCH', body: JSON.stringify({status}) });
      await load();
      setNotice(status === 'disabled' ? 'Acesso suspenso.' : 'Conta reativada.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Erro ao alterar acesso.'); }
    finally { setBusy(false); }
  }

  async function issue(user: UserRow) {
    if (!window.confirm('Confirme a identidade de ' + user.name + ' antes de gerar o código. Continuar?')) return;
    setBusy(true);setError('');setRecovery(null);
    try {
      const result = await apiRequest<{code:string}>('/passwords/issue/'+user.id,{method:'POST'});
      setRecovery({name:user.name,code:result.code});
    } catch(e){setError(e instanceof Error?e.message:'Erro ao gerar código.');}
    finally{setBusy(false);}
  }

  const filtered = data?.users.filter(u => (u.name + ' ' + u.email).toLowerCase().includes(search.toLowerCase())) ?? [];

  return <div className="dashboard users-page">
    <section className="card">
      <div className="card-head users-head">
        <h3>Contas internas</h3>
        <button className="button primary" disabled={!data || busy} onClick={() => setShowForm(v => !v)}>{showForm ? 'Cancelar' : 'Criar utilizador'}</button>
      </div>
      <p className="muted">Apenas contas criadas por responsáveis autorizados podem aceder ao portal.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="users-notice" role="status">{notice}</p>}
      {recovery && <section className="users-form"><strong>Código para {recovery.name}</strong><p className="muted">Entregue por canal seguro. Válido por 30 minutos.</p><input readOnly value={recovery.code} aria-label="Código de recuperação" onFocus={e=>e.target.select()} /><button className="button users-secondary" onClick={()=>setRecovery(null)}>Fechar código</button></section>}
      {showForm && data && <UserForm roles={data.roles} busy={busy} onCreate={create} />}
    </section>
    <section className="card">
      <label className="field">Pesquisar por nome ou email<input value={search} onChange={e => setSearch(e.target.value)} placeholder="Pesquisar utilizador" /></label>
      {!data ? <p className="muted">{error ? 'Não foi possível carregar.' : 'A carregar…'}</p> : filtered.length === 0 ? <p className="muted">Nenhum utilizador encontrado.</p> :
      <ul className="users-list">{filtered.map(user => (
        <li key={user.id}>
          <div className="user-info"><strong>{user.name}</strong><span>{user.email}</span><span>{roleNames[user.role]}</span></div>
          <div className="user-actions">
            {user.role!=='admin' && <Link className="button users-secondary permission-link" to={'/staff/users/'+user.id+'/permissions'}>Permissões</Link>}
            <span className={'user-status ' + user.status}>{user.status === 'active' ? 'Ativo' : 'Suspenso'}</span>
            {user.status==='active' && <button type="button" className="button users-secondary" disabled={busy} onClick={()=>void issue(user)}>Recuperar acesso</button>}
            <button type="button" className="button users-secondary" disabled={busy} onClick={() => void toggle(user)}>{user.status === 'active' ? 'Suspender' : 'Reativar'}</button>
          </div>
        </li>
      ))}</ul>}
    </section>
  </div>;
}
