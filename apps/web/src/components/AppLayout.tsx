import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../auth';
import { apiRequest } from '../lib/api';
import type { PermissionsData } from '../lib/permissions';

const roleLabels: Record<string, string> = {
  owner: 'Proprietário',
  admin: 'Administrador',
  developer: 'Programador',
  commercial: 'Comercial',
  technician: 'Técnico',
  finance: 'Financeiro'
};


export function AppLayout() {
  const { user, logout } = useAuth();
  const pathname = useLocation().pathname;
  const technician=user?.role==='technician';
  const visitsPath=technician?'/staff/technical-visits':'/staff/calendar';
  const visitsLabel=technician?'Visitas atribuídas':'Agenda';
  const pageTitle = pathname.startsWith('/staff/work-orders')?'Ordens de trabalho': pathname.startsWith('/staff/quotes')?'Orçamentos': pathname.startsWith('/staff/technical-visits')?'Visitas atribuídas': pathname==='/staff/calendar'?'Agenda': pathname==='/staff/requests'?'Pedidos e intervenções': pathname==='/staff/company'?'Configurações da empresa': pathname==='/staff/suppliers'?'Fornecedores':pathname==='/staff/inventory'?'Inventário': pathname==='/staff/sage' ? 'Arquivo Sage' : pathname === '/staff/clients' ? 'Clientes' : pathname === '/staff/audit' ? 'Auditoria' : pathname === '/staff/developer' ? 'Painel do programador' : pathname.endsWith('/permissions') ? 'Permissões do funcionário' : pathname === '/staff/users' ? 'Gestão de utilizadores' : 'Visão geral';
  const [menuOpen, setMenuOpen] = useState(false);
  const [access,setAccess]=useState<PermissionsData|null>(null);
  useEffect(()=>{
    let active=true;
    setAccess(null);
    if(user) apiRequest<PermissionsData>('/permissions/me')
      .then(data=>{if(active)setAccess(data);})
      .catch(()=>{if(active)setAccess(null);});
    return ()=>{active=false;};
  },[user?.id,pathname]);
  const visible=access?.catalog.filter(m=>access.permissions.some(p=>p.module===m.id && p.view)) ?? [];
  const upcomingModules=[...new Set(visible.map(m=>m.group))].map(section=>({
    section,items:visible.filter(m=>m.group===section).map(m=>m.label)
  }));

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

          {['developer','admin'].includes(user.role) && (
            <NavLink onClick={()=>setMenuOpen(false)} to="/staff/audit" className={({isActive})=>`nav-item${isActive?' active':''}`}>
              <span className="nav-dot"/> Auditoria
            </NavLink>
          )}

          <NavLink onClick={() => setMenuOpen(false)} to="/staff/change-password" className="nav-item">
            <span className="nav-dot" /> Alterar palavra-passe
          </NavLink>

          {['owner','admin','developer'].includes(user.role)&&
            <NavLink to="/staff/company" className="nav-item" onClick={()=>setMenuOpen(false)}><span className="nav-dot"/>Configurações da empresa</NavLink>}
          {['owner','admin','developer'].includes(user.role)&&
            <NavLink to="/staff/suppliers" className="nav-item" onClick={()=>setMenuOpen(false)}>
              <span className="nav-dot"/>Fornecedores
            </NavLink>}
          {upcomingModules.map((group) => (
            <div key={group.section}>
              <p className="nav-label">{group.section}</p>
              {group.items.map((item) => item==='Ordens de trabalho' ? (
                <NavLink key={item} to="/staff/work-orders" className="nav-item" onClick={()=>setMenuOpen(false)}><span className="nav-dot"/>Ordens de trabalho</NavLink>
              ) : item==='Orçamentos' ? (<NavLink key={item} to="/staff/quotes" className="nav-item" onClick={()=>setMenuOpen(false)}><span className="nav-dot"/>Orçamentos</NavLink>) : item==='Agenda' ? (<NavLink key={item} to={visitsPath} className="nav-item" onClick={()=>setMenuOpen(false)}><span className="nav-dot"/>{visitsLabel}</NavLink>) : item==='Pedidos' ? (<NavLink key={item} to="/staff/requests" className="nav-item" onClick={()=>setMenuOpen(false)}><span className="nav-dot"/>Pedidos e intervenções</NavLink>) : item==='Inventário' ? (<NavLink key={item} to="/staff/inventory" className="nav-item" onClick={()=>setMenuOpen(false)}><span className="nav-dot"/>Inventário</NavLink>) : item==='Clientes' ? (
                <NavLink key={item} to="/staff/clients" onClick={()=>setMenuOpen(false)} className={({isActive})=>`nav-item${isActive?' active':''}`}><span className="nav-dot"/>Clientes</NavLink>
              ) : (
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
          <span className="phase-badge">Fase 1 · Comercial</span>
        </header>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
