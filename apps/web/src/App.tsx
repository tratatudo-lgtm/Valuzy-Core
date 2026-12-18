import { WorkOrdersPage } from './pages/WorkOrdersPage';
import { QuotesPage } from './pages/QuotesPage';
import { CalendarPage } from './pages/CalendarPage';
import { TechnicalVisitsPage } from './pages/TechnicalVisitsPage';
import { TechnicalVisitDetailPage } from './pages/TechnicalVisitDetailPage';
import { RequestsPage } from './pages/RequestsPage';
import { Navigate, Outlet, Route, Routes, useParams } from 'react-router-dom';
import { useAuth } from './auth';
import { AppLayout } from './components/AppLayout';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';

import { DeveloperPage } from './pages/DeveloperPage';

import { UsersPage } from './pages/UsersPage';

import { ChangePasswordPage, RecoverPasswordPage } from './pages/PasswordPages';

import { PermissionsPage } from './pages/PermissionsPage';

import { AuditPage } from './pages/AuditPage';

import { ClientsPage } from './pages/ClientsPage';

import { SagePage } from './pages/SagePage';

import { CompanyPage } from './pages/CompanyPage';
import { RecordsPage } from './pages/RecordsPage';

function SageRoute(){
  return useAuth().user?.role==='developer'?<SagePage/>:<Navigate to="/staff" replace/>;
}

function CalendarRoute(){
  return useAuth().user?.role==='technician'?<Navigate to="/staff/technical-visits" replace/>:<CalendarPage/>;
}

function TechnicalVisitsRoute(){
  const {id}=useParams();
  if(useAuth().user?.role!=='technician')return <Navigate to="/staff/calendar" replace/>;
  return id?<TechnicalVisitDetailPage/>:<TechnicalVisitsPage/>;
}

function AuditRoute() {
  const {user}=useAuth();
  return user && ['developer','admin'].includes(user.role)
    ? <AuditPage/> : <Navigate to="/staff" replace/>;
}

function PermissionsRoute() {
  const {user}=useAuth();
  return user && ['developer','admin'].includes(user.role)
    ? <PermissionsPage/> : <Navigate to="/staff" replace/>;
}

function UsersRoute() {
  const { user } = useAuth();
  return user && ['developer', 'admin'].includes(user.role)
    ? <UsersPage /> : <Navigate to="/staff" replace />;
}

function DeveloperRoute() {
  const { user } = useAuth();
  return user?.role === 'developer' ? <DeveloperPage /> : <Navigate to="/staff" replace />;
}

function ProtectedRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="boot">
        <div className="brand-mark small">V</div>
        <p>A carregar…</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/staff/login" replace />;
  }

  if (user.mustChangePassword) return <Navigate to="/staff/change-password" replace />;
  return <Outlet />;
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<Navigate to="/staff/login" replace />} />
      <Route path="/staff/login" element={<LoginPage />} />
      <Route path="/staff/change-password" element={<ChangePasswordPage />} />
      <Route path="/staff/recover-password" element={<RecoverPasswordPage />} />
      <Route path="/" element={<Navigate to="/staff" replace />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/staff" element={<AppLayout />}>
          <Route path="sage" element={<SageRoute/>}/>
          <Route path="quotes" element={<QuotesPage/>}/>
          <Route path="quotes/:id" element={<QuotesPage/>}/>
          <Route path="work-orders" element={<WorkOrdersPage/>}/>
          <Route path="work-orders/:id" element={<WorkOrdersPage/>}/>
          <Route path="calendar" element={<CalendarRoute/>}/>
          <Route path="technical-visits" element={<TechnicalVisitsRoute/>}/>
          <Route path="technical-visits/:id" element={<TechnicalVisitsRoute/>}/>
          <Route path="requests" element={<RequestsPage/>}/>
          <Route path="company" element={<CompanyPage/>}/>
          <Route path="suppliers" element={<RecordsPage key="suppliers" section="suppliers"/>}/>
          <Route path="inventory" element={<RecordsPage key="inventory" section="inventory"/>}/>
          <Route index element={<DashboardPage />} />
          <Route path="developer" element={<DeveloperRoute />} />
          <Route path="users" element={<UsersRoute />} />
          <Route path="audit" element={<AuditRoute/>} />
          <Route path="clients" element={<ClientsPage/>} />
          <Route path="users/:id/permissions" element={<PermissionsRoute/>} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/staff" replace />} />
    </Routes>
  );
}
