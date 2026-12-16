import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../auth';

const roleLabels: Record<string, string> = {
  owner: 'Proprietário',
  admin: 'Administrador',
  developer: 'Programador',
  commercial: 'Comercial',
  technician: 'Técnico',
  finance: 'Financeiro'
};

const upcomingModules = [
  { section: 'Comercial', items: ['Clientes', 'Leads', 'Orçamentos'] },
  { section: 'Operação', items: ['Ordens de trabalho', 'Agenda', 'Inventário'] },
  { section: 'Financeiro', items: ['Faturação', 'Contas correntes'] }
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const pathname = useLocation().pathname;
  const pageTitle = pathname === '/staff/developer' ? 'Painel do programador' : pathname === '/staff/users' ? 'Gestão de utilizadores' : 'Visão geral';
  const [menuOpen, setMenuOpen] = useState(false);

  if (!user) {
    return null;
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar${menuOpen ? " menu-open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-mark small">V</div>
          <div>
            <strong>Valuzy</strong>
            <span>Core</span>
          </div>
        </div>

        <button className="mobile-menu" type="button" aria-expanded={menuOpen} aria-controls="staff-menu" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? "Fechar menu" : "☰ Menu"}</button>
        <nav id="staff-menu" className="sidebar-nav" aria-label="Navegação principal">
          <p className="nav-label">Geral</p>
          <NavLink onClick={() => setMenuOpen(false)} to="/staff" end className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
            <span className="nav-dot" />
            Visão geral
          </NavLink>

          {user.role === 'developer' && (
            <NavLink onClick={() => setMenuOpen(false)} to="/staff/developer" className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
              <span className="nav-dot" /> Painel do programador
            </NavLink>
          )}

          {['developer', 'admin'].includes(user.role) && (
            <NavLink onClick={() => setMenuOpen(false)} to="/staff/users" className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
              <span className="nav-dot" /> Utilizadores
            </NavLink>
          )}

          <NavLink onClick={() => setMenuOpen(false)} to="/staff/change-password" className="nav-item">
            <span className="nav-dot" /> Alterar palavra-passe
          </NavLink>

          {upcomingModules.map((group) => (
            <div key={group.section}>
              <p className="nav-label">{group.section}</p>
              {group.items.map((item) => (
                <span key={item} className="nav-item disabled" aria-disabled="true">
                  <span className="nav-dot" />
                  {item}
                  <em>breve</em>
                </span>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-foot">
          <p className="sidebar-company">Valuzy</p>
          <p className="sidebar-user">
            {user.name} · {roleLabels[user.role] ?? user.role}
          </p>
          <button className="link-button" type="button" onClick={() => void logout()}>
            Terminar sessão
          </button>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">Portal de funcionários</p>
            <h1>{pageTitle}</h1>
          </div>
          <span className="phase-badge">Fase 0 · Fundação</span>
        </header>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
