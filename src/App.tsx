import { Refine, Authenticated } from '@refinedev/core';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import routerProvider from '@refinedev/react-router';

import { dataProvider } from './providers/data-provider';
import { authProvider } from './providers/auth-provider';
import { Layout } from './components/layout';
import { ToastProvider } from './components/ui/toast';
import { SiteSettingsProvider } from './contexts/site-settings';
import { DashboardPage } from './pages/dashboard';
import { UserList, UserCreate, UserEdit, UserShow } from './pages/users';
import { RoleList, RoleCreate, RoleEdit } from './pages/roles';
import { SettingsPage } from './pages/settings';
import { LoginPage } from './pages/login';

import './index.css';

function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
      <SiteSettingsProvider>
      <Refine
        dataProvider={dataProvider}
        authProvider={authProvider}
        routerProvider={routerProvider}
        resources={[
          {
            name: 'dashboard',
            list: '/',
          },
          {
            name: 'users',
            list: '/users',
            create: '/users/create',
            edit: '/users/edit/:uuid',
            show: '/users/show/:uuid',
          },
          {
            name: 'roles',
            list: '/roles',
            create: '/roles/create',
            edit: '/roles/edit/:id',
          },
        ]}
        options={{
          syncWithLocation: true,
          warnWhenUnsavedChanges: true,
        }}
      >
        <Routes>
          {/* Public route - redirect to dashboard if already logged in */}
          <Route
            path="/login"
            element={
              <Authenticated key="login" fallback={<LoginPage />}>
                <Navigate to="/" />
              </Authenticated>
            }
          />
          
          {/* Protected routes - redirect to login if not authenticated */}
          <Route
            element={
              <Authenticated key="protected" fallback={<Navigate to="/login" />}>
                <Layout />
              </Authenticated>
            }
          >
            <Route index element={<DashboardPage />} />
            {/* Users */}
            <Route path="/users" element={<UserList />} />
            <Route path="/users/create" element={<UserCreate />} />
            <Route path="/users/edit/:uuid" element={<UserEdit />} />
            <Route path="/users/show/:uuid" element={<UserShow />} />
            {/* Roles */}
            <Route path="/roles" element={<RoleList />} />
            <Route path="/roles/create" element={<RoleCreate />} />
            <Route path="/roles/edit/:id" element={<RoleEdit />} />
            {/* Settings */}
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
        </Routes>
      </Refine>
      </SiteSettingsProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
