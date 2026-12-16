import { useAuth } from '../auth';

const foundation = [
  { label: 'Estrutura do projeto e API', status: 'Concluído' },
  { label: 'Autenticação, sessão e perfis', status: 'Concluído' },
  { label: 'Schema inicial e migrações', status: 'Concluído' },
  { label: 'Perfis de utilizador', status: 'Concluído' },
  { label: 'Primeiro módulo de negócio', status: 'Concluído' }
];

const flow = ['Pedido', 'Orçamento', 'Ordem de trabalho', 'Fatura', 'Pagamento'];

export function DashboardPage() {
  const { user } = useAuth();

  return (
    <div className="dashboard">
      <section className="hero-card">
        <div>
          <p className="eyebrow">Sessão iniciada</p>
          <h2>Olá, {user?.name.split(' ')[0]}.</h2>
          <p className="muted">
            A gestão de clientes já está disponível. O próximo passo é ligar os pedidos aos clientes e aos orçamentos.
          </p>
        </div>
        <div className="hero-meta">
          <span>Empresa</span>
          <strong>Valuzy</strong>
          <span>Ambiente</span>
          <strong>Desenvolvimento</strong>
        </div>
      </section>

      <section className="flow-card">
        <p className="eyebrow">Fluxo alvo</p>
        <ol className="flow">
          {flow.map((step, index) => (
            <li key={step}>
              <span>{String(index + 1).padStart(2, '0')}</span>
              {step}
            </li>
          ))}
        </ol>
        <p className="muted small">
          Tudo no sistema gira à volta da ordem de trabalho. Um módulo só entra se alimentar ou consumir este
          fluxo.
        </p>
      </section>

      <div className="grid-two">
        <section className="card">
          <div className="card-head">
            <h3>Fase 0 · Fundação</h3>
            <span className="tag">Concluída</span>
          </div>
          <ul className="checklist">
            {foundation.map((item) => (
              <li key={item.label}>
                <span className={`check ${item.status.toLowerCase()}`} aria-hidden="true" />
                <span>{item.label}</span>
                <em>{item.status}</em>
              </li>
            ))}
          </ul>
        </section>

        <section className="card">
          <div className="card-head">
            <h3>Próximo marco</h3>
            <span className="tag muted-tag">Fase 1</span>
          </div>
          <p className="muted">
            Entrada pública e interna de pedidos, leads, visitas técnicas e orçamentos com aprovação do
            cliente.
          </p>
          <ul className="plain-list">
            <li>Pedido público e marcação</li>
            <li>Lead, conversa e visita técnica</li>
            <li>Orçamento versionado e aprovação</li>
          </ul>
        </section>
      </div>

      <section className="empty-state">
        <p className="eyebrow">Módulos de negócio</p>
        <h3>Gestão de clientes</h3>
        <p className="muted">
          A ficha de cliente está disponível no menu, conforme as permissões do utilizador.
        </p>
      </section>
    </div>
  );
}
