import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../auth';
import { apiRequest } from '../lib/api';

function PasswordForm({ recovery }: { recovery: boolean }) {
  const { user, logout, loading } = useAuth();
  const [old, setOld] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  const [done,setDone] = useState(false);
  if (!recovery && loading) return <p>A carregar…</p>;
  if (!recovery && !user && !done) return <Navigate to="/staff/login" replace />;
  async function submit(e: FormEvent) {
    e.preventDefault(); setError('');
    if (next !== confirm) { setError('As palavras-passe não coincidem.'); return; }
    setBusy(true);
    try {
      await apiRequest(recovery?'/passwords/recover':'/passwords/change',{
        method:'POST', body: JSON.stringify(recovery?{code:old.trim(),newPassword:next}:{oldPassword:old,newPassword:next})
      });
      setOld(''); setNext(''); setConfirm(''); setDone(true);
      if(user) await logout();
    } catch(e){setError(e instanceof Error?e.message:'Não foi possível concluir.');}
    finally{setBusy(false);}
  }
  return <main className="login-panel" style={{minHeight:'100vh'}}>
    <form className="login-form" onSubmit={submit}>
      <div className="brand-mark">V</div>
      <h2>{recovery?'Recuperar palavra-passe':'Alterar palavra-passe'}</h2>
      {done ? <><p role="status">Palavra-passe atualizada. Entre novamente com a nova palavra-passe.</p><Link to="/staff/login">Entrar</Link></> : <>
        <p className="muted">{recovery?'Solicite um código ao responsável autorizado. O código é válido durante 30 minutos.':user?.mustChangePassword?'Altere a palavra-passe inicial antes de aceder ao portal.':'Defina uma nova palavra-passe para a sua conta.'}</p>
        {error && <p className="form-error" role="alert">{error}</p>}
        <label className="field">{recovery?'Código de recuperação':'Palavra-passe atual'}<input type="password" autoComplete={recovery?'off':'current-password'} required value={old} onChange={e=>setOld(e.target.value)}/></label>
        <label className="field">Nova palavra-passe<input type="password" autoComplete="new-password" required minLength={12} maxLength={72} value={next} onChange={e=>setNext(e.target.value)}/></label>
        <label className="field">Confirmar nova palavra-passe<input type="password" autoComplete="new-password" required minLength={12} maxLength={72} value={confirm} onChange={e=>setConfirm(e.target.value)}/></label>
        <button className="button primary" disabled={busy || new TextEncoder().encode(next).length>72} type="submit">{busy?'A guardar…':'Guardar nova palavra-passe'}</button>
        {recovery?<Link to="/staff/login">Voltar ao login</Link>:user?.mustChangePassword?<button className="button" type="button" onClick={()=>void logout()}>Terminar sessão</button>:<Link to="/staff">Voltar ao portal</Link>}
      </>}
    </form>
  </main>;
}

export function ChangePasswordPage(){return <PasswordForm recovery={false}/>;}
export function RecoverPasswordPage(){return <PasswordForm recovery/>;}
