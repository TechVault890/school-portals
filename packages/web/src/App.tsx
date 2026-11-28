import { Routes, Route, Navigate } from 'react-router-dom';
import { Layout, ProtectedRoute } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { TenantsPage } from './pages/TenantsPage';
import { MembershipsPage } from './pages/MembershipsPage';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route
        element={
          <Layout>
            <ProtectedRoute>
              <Routes>
                <Route index element={<Navigate to="/tenants" replace />} />
                <Route path="tenants" element={<TenantsPage />} />
                <Route path="memberships" element={<MembershipsPage />} />
              </Routes>
            </ProtectedRoute>
          </Layout>
        }
      >
        <Route path="/" element={<Navigate to="/tenants" replace />} />
      </Route>
    </Routes>
  );
}
