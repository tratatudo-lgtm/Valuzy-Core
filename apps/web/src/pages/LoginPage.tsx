import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../auth';
import { ApiError } from '../lib/api';

export function LoginPage() {
  const { user, login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to="/staff" replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await login(email, password);
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : 'Não foi possível entrar');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="login">
      <section className="login-brand">
        <div className="brand-mark">V</div>
        <div>
          <p className="eyebrow">Valuzy Core</p>
          <h1>Da chamada à fatura, num só sistema.</h1>
          <p className="brand-copy">
            Atendimento, orçamentos, ordens de trabalho e financeiro ligados ao mesmo fluxo. Sem folhas de
            cálculo paralelas.
          </p>
        </div>
        <ul className="brand-flow">
          <li>Pedido do cliente</li>
          <li>Orçamento aprovado</li>
          <li>Obra executada</li>
          <li>Fatura emitida</li>
        </ul>
        <p className="brand-foot">Valuzy · Valença</p>
      </section>

      <section className="login-panel">
        <form className="login-form" onSubmit={handleSubmit}>
          <div>
            <p className="eyebrow">Portal de funcionários</p>
            <h2>Entrar</h2>
            <p className="muted">Use as credenciais da sua conta.</p>
          </div>

          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}

          <label className="field">
            <span>Email</span>
            <input
              type="email"
              name="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="nome@exemplo.pt"
            />
          </label>

          <label className="field">
            <span>Palavra-passe</span>
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••••••"
            />
          </label>

          <button className="button primary" type="submit" disabled={submitting}>
            {submitting ? 'A entrar…' : 'Entrar'}
          </button>

          <Link className="users-link" to="/staff/recover-password">Recuperar palavra-passe</Link>
          <p className="login-note">Acesso exclusivo a funcionários autorizados. As contas são criadas pela administração.</p>
        </form>
      </section>
    </main>
  );
}
