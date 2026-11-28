import { Routes, Route, Navigate } from 'react-router-dom';
import { Layout, ProtectedRoute } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { TenantsPage } from './pages/TenantsPage';
import { MembershipsPage } from './pages/MembershipsPage';
import { CoursesPage } from './pages/CoursesPage';
import { StudentsPage } from './pages/StudentsPage';
import { EnrollmentsPage } from './pages/EnrollmentsPage';
import { GradesPage } from './pages/GradesPage';
import { InvoicesPage } from './pages/InvoicesPage';
import { PaymentsPage } from './pages/PaymentsPage';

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
                <Route path="courses" element={<CoursesPage />} />
                <Route path="students" element={<StudentsPage />} />
                <Route path="enrollments" element={<EnrollmentsPage />} />
                <Route path="grades" element={<GradesPage />} />
                <Route path="invoices" element={<InvoicesPage />} />
                <Route path="payments" element={<PaymentsPage />} />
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
