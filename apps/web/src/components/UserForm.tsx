import { useState, type FormEvent } from 'react';
import { roleNames, type ManagedRole } from '../lib/user-management';

export type UserInput = { name: string; email: string; role: ManagedRole; password: string };

export function UserForm({ roles, busy, onCreate }: {
  roles: ManagedRole[]; busy: boolean; onCreate: (input: UserInput) => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<ManagedRole>(roles[0] ?? 'commercial');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    await onCreate({ name, email, role, password });
    setPassword('');
  }
  return <form className="users-form" onSubmit={submit} autoComplete="off">
    <label className="field">Nome<input required minLength={2} maxLength={120} value={name} onChange={e => setName(e.target.value)} /></label>
    <label className="field">Email de acesso<input type="email" required maxLength={254} autoComplete="off" value={email} onChange={e => setEmail(e.target.value)} /></label>
    <label className="field">Perfil<select value={role} onChange={e => setRole(e.target.value as ManagedRole)}>{roles.map(r => <option key={r} value={r}>{roleNames[r]}</option>)}</select></label>
    <label className="field">Palavra-passe inicial<input type={visible ? 'text' : 'password'} required minLength={12} maxLength={72} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} /></label>
    <label className="users-show"><input type="checkbox" checked={visible} onChange={e => setVisible(e.target.checked)} /> Mostrar palavra-passe</label>
    <p className="muted small">Use uma palavra-passe única, com pelo menos 12 caracteres, e entregue-a por um canal seguro. O funcionário terá de a alterar no primeiro acesso.</p>
    <button className="button primary" disabled={busy || new TextEncoder().encode(password).length > 72} type="submit">{busy ? 'A criar…' : 'Guardar conta'}</button>
  </form>;
}
