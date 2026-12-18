import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';

type Status = { api: 'up'; database: 'up' | 'down'; uptimeSeconds: number };

export function DeveloperPage() {
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);
    apiRequest<Status>('/developer/status')
      .then(data => { if (active) setStatus(data); })
      .catch(() => { if (active) { setError(true); setStatus(null); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [refresh]);

  return (
    <div className="dashboard">
      <section className="hero-card">
        <div>
          <p className="eyebrow">Acesso reservado</p>
          <h2>Área de desenvolvimento</h2>
          <p className="muted">Diagnóstico técnico do Valuzy. Separado da administração da empresa.</p>
        </div>
      </section>
      <section className="card">
        <div className="card-head">
          <h3>Estado dos serviços</h3>
          <button type="button" className="link-button" disabled={loading} onClick={() => setRefresh(n => n + 1)}>Atualizar</button>
        </div>
        {loading ? <p role="status">A verificar…</p> : error ? (
          <p role="alert">Não foi possível consultar os serviços.</p>
        ) : status && (
          <ul className="plain-list">
            <li>API: Operacional</li>
            <li>Base de dados: {status.database === 'up' ? 'Operacional' : 'Indisponível'}</li>
            <li>Tempo de execução da API: {Math.floor(status.uptimeSeconds / 60)} min</li>
          </ul>
        )}
      </section>
      <section className="card">
        <h3>Acessos e segurança</h3>
        <p className="muted">Perfil de programador exclusivo. Gere os acessos internos sem alterar a administração da empresa.</p>
        <div className="audit-links"><Link className="users-link" to="/staff/sage">Consultar dados Sage</Link><Link className="users-link" to="/staff/users">Gerir utilizadores</Link><Link className="users-link" to="/staff/audit">Consultar auditoria</Link></div>
      </section>
    </div>
  );
}
