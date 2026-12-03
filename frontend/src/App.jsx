import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { getMe, logout } from './api/auth.js';
import { AuthContext } from './context/AuthContext.jsx';
import Loader from './components/Loader.jsx';
import ClientLoginPage from './pages/auth/ClientLoginPage.jsx';
import RegisterPage from './pages/auth/RegisterPage.jsx';
import StaffLoginPage from './pages/auth/StaffLoginPage.jsx';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage.jsx';
import ChangePasswordPage from './pages/auth/ChangePasswordPage.jsx';
import ClientHomePage from './pages/client/ClientHomePage.jsx';
import ClientCarsPage from './pages/client/CarsPage.jsx';
import BookPage from './pages/client/BookPage.jsx';
import ClientOrdersPage from './pages/client/OrdersPage.jsx';
import ClientOrderCardPage from './pages/client/OrderCardPage.jsx';
import AdminHomePage from './pages/admin/AdminHomePage.jsx';
import DirectoriesPage from './pages/admin/DirectoriesPage.jsx';
import CategoriesPage from './pages/admin/CategoriesPage.jsx';
import ServicesPage from './pages/admin/ServicesPage.jsx';
import BaysPage from './pages/admin/BaysPage.jsx';
import PaymentsPage from './pages/admin/PaymentsPage.jsx';
import UsersPage from './pages/dbadmin/UsersPage.jsx';
import MonitoringPage from './pages/dbadmin/MonitoringPage.jsx';
import LogsPage from './pages/dbadmin/LogsPage.jsx';
import BackupsPage from './pages/dbadmin/BackupsPage.jsx';
import RestorePage from './pages/dbadmin/RestorePage.jsx';
import ArchivePage from './pages/dbadmin/ArchivePage.jsx';
import IntegrityPage from './pages/dbadmin/IntegrityPage.jsx';
import MasterHomePage from './pages/master/MasterHomePage.jsx';
import MasterBaysPage from './pages/master/BaysPage.jsx';
import ClientsPage from './pages/staff/ClientsPage.jsx';
import ClientFormPage from './pages/staff/ClientFormPage.jsx';
import ClientCardPage from './pages/staff/ClientCardPage.jsx';
import CarsPage from './pages/staff/CarsPage.jsx';
import CarFormPage from './pages/staff/CarFormPage.jsx';
import CarCardPage from './pages/staff/CarCardPage.jsx';
import WorkOrdersPage from './pages/staff/WorkOrdersPage.jsx';
import WorkOrderFormPage from './pages/staff/WorkOrderFormPage.jsx';
import WorkOrderCardPage from './pages/staff/WorkOrderCardPage.jsx';
import MechanicHomePage from './pages/mechanic/MechanicHomePage.jsx';
import MechanicOrdersPage from './pages/mechanic/MechanicOrdersPage.jsx';
import MechanicOrderCardPage from './pages/mechanic/MechanicOrderCardPage.jsx';
import StorekeeperHomePage from './pages/storekeeper/StorekeeperHomePage.jsx';
import PartsPage from './pages/storekeeper/PartsPage.jsx';
import ShortagePage from './pages/storekeeper/ShortagePage.jsx';
import PurchasesPage from './pages/storekeeper/PurchasesPage.jsx';
import SuppliersPage from './pages/storekeeper/SuppliersPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';


const ROLE_HOME = {
  'администратор': '/admin',
  'администратор БД': '/dbadmin/users',
  'мастер-приёмщик': '/master',
  'механик': '/mechanic',
  'кладовщик': '/storekeeper',
};

function homePath(user) {
  if (!user) return '/login';
  if (user.type === 'client') return '/client';
  return ROLE_HOME[user.role] ?? '/no-access';
}

function afterLoginPath(user) {
  if (!user) return '/login';
  if (user.mustChangePassword && user.role !== 'администратор БД') return '/password';
  return homePath(user);
}

function AppRoutes() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    getMe()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const dark = user?.theme === 'dark';
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
  }, [user?.theme]);

  function handleLogin(account) {
    setUser(account);
    navigate(afterLoginPath(account), { replace: true });
  }

  function handlePasswordChanged(account) {
    setUser(account);
    navigate(homePath(account), { replace: true });
  }

  async function handleLogout() {
    const loginPage = user?.type === 'staff' ? '/staff/login' : '/login';
    await logout().catch(() => {});
    setUser(null);
    navigate(loginPage, { replace: true });
  }

  if (loading) return <Loader />;


  const guestOnly = (page) => (user ? <Navigate to={afterLoginPath(user)} replace /> : page);

  const staffOnly = (role, Page) => {
    if (!user) return <Navigate to="/staff/login" replace />;
    if (user.type !== 'staff' || user.role !== role) return <Navigate to={homePath(user)} replace />;
    if (user.mustChangePassword && user.role !== 'администратор БД') return <Navigate to="/password" replace />;
    return <Page user={user} onLogout={handleLogout} />;
  };

  const clientOnly = (Page) => {
    if (!user) return <Navigate to="/login" replace />;
    if (user.type !== 'client') return <Navigate to={homePath(user)} replace />;
    if (user.mustChangePassword) return <Navigate to="/password" replace />;
    return <Page user={user} onLogout={handleLogout} />;
  };

  return (
    <AuthContext.Provider value={{ user, setUser }}>
    <Routes>
      <Route path="/" element={<Navigate to={user ? afterLoginPath(user) : '/login'} replace />} />

      <Route path="/login" element={guestOnly(<ClientLoginPage onLogin={handleLogin} />)} />
      <Route path="/forgot-password" element={guestOnly(<ForgotPasswordPage />)} />
      <Route path="/register" element={guestOnly(<RegisterPage onLogin={handleLogin} />)} />
      <Route path="/staff/login" element={guestOnly(<StaffLoginPage onLogin={handleLogin} />)} />
      <Route
        path="/password"
        element={
          !user ? (
            <Navigate to="/login" replace />
          ) : user.role === 'администратор БД' ? (
            <Navigate to={homePath(user)} replace />
          ) : (
            <ChangePasswordPage user={user} onLogout={handleLogout} onChanged={handlePasswordChanged} />
          )
        }
      />

      <Route path="/client" element={clientOnly(ClientHomePage)} />
      <Route path="/client/cars" element={clientOnly(ClientCarsPage)} />
      <Route path="/client/book" element={clientOnly(BookPage)} />
      <Route path="/client/orders" element={clientOnly(ClientOrdersPage)} />
      <Route path="/client/orders/:id" element={clientOnly(ClientOrderCardPage)} />

      <Route path="/admin" element={staffOnly('администратор', AdminHomePage)} />
      <Route path="/admin/directories" element={staffOnly('администратор', DirectoriesPage)} />
      <Route path="/admin/categories" element={staffOnly('администратор', CategoriesPage)} />
      <Route path="/admin/services" element={staffOnly('администратор', ServicesPage)} />
      <Route path="/admin/bays" element={staffOnly('администратор', BaysPage)} />
      <Route path="/admin/clients" element={staffOnly('администратор', ClientsPage)} />
      <Route path="/admin/clients/:id" element={staffOnly('администратор', ClientCardPage)} />
      <Route path="/admin/cars" element={staffOnly('администратор', CarsPage)} />
      <Route path="/admin/cars/:id" element={staffOnly('администратор', CarCardPage)} />
      <Route path="/admin/orders" element={staffOnly('администратор', WorkOrdersPage)} />
      <Route path="/admin/orders/:id" element={staffOnly('администратор', WorkOrderCardPage)} />
      <Route path="/admin/payments" element={staffOnly('администратор', PaymentsPage)} />
      <Route path="/dbadmin" element={<Navigate to="/dbadmin/users" replace />} />
      <Route path="/dbadmin/users" element={staffOnly('администратор БД', UsersPage)} />
      <Route path="/dbadmin/backups" element={staffOnly('администратор БД', BackupsPage)} />
      <Route path="/dbadmin/restore" element={staffOnly('администратор БД', RestorePage)} />
      <Route path="/dbadmin/archive" element={staffOnly('администратор БД', ArchivePage)} />
      <Route path="/dbadmin/logs" element={staffOnly('администратор БД', LogsPage)} />
      <Route path="/dbadmin/monitoring" element={staffOnly('администратор БД', MonitoringPage)} />
      <Route path="/dbadmin/integrity" element={staffOnly('администратор БД', IntegrityPage)} />
      <Route path="/master" element={staffOnly('мастер-приёмщик', MasterHomePage)} />
      <Route path="/master/bays" element={staffOnly('мастер-приёмщик', MasterBaysPage)} />
      <Route path="/master/clients" element={staffOnly('мастер-приёмщик', ClientsPage)} />
      <Route path="/master/clients/new" element={staffOnly('мастер-приёмщик', ClientFormPage)} />
      <Route path="/master/clients/:id" element={staffOnly('мастер-приёмщик', ClientCardPage)} />
      <Route path="/master/cars" element={staffOnly('мастер-приёмщик', CarsPage)} />
      <Route path="/master/cars/new" element={staffOnly('мастер-приёмщик', CarFormPage)} />
      <Route path="/master/cars/:id" element={staffOnly('мастер-приёмщик', CarCardPage)} />
      <Route path="/master/orders" element={staffOnly('мастер-приёмщик', WorkOrdersPage)} />
      <Route path="/master/orders/new" element={staffOnly('мастер-приёмщик', WorkOrderFormPage)} />
      <Route path="/master/orders/:id" element={staffOnly('мастер-приёмщик', WorkOrderCardPage)} />
      <Route path="/mechanic" element={staffOnly('механик', MechanicHomePage)} />
      <Route path="/mechanic/orders" element={staffOnly('механик', MechanicOrdersPage)} />
      <Route path="/mechanic/orders/:id" element={staffOnly('механик', MechanicOrderCardPage)} />
      <Route path="/storekeeper" element={staffOnly('кладовщик', StorekeeperHomePage)} />
      <Route path="/storekeeper/parts" element={staffOnly('кладовщик', PartsPage)} />
      <Route path="/storekeeper/suppliers" element={staffOnly('кладовщик', SuppliersPage)} />
      <Route path="/storekeeper/shortage" element={staffOnly('кладовщик', ShortagePage)} />
      <Route path="/storekeeper/purchases" element={staffOnly('кладовщик', PurchasesPage)} />

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
    </AuthContext.Provider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
