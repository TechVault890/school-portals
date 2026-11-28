import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { Button } from './Button';

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { path: '/tenants', label: 'Tenants' },
    { path: '/memberships', label: 'Memberships' },
    { path: '/courses', label: 'Courses' },
    { path: '/students', label: 'Students' },
    { path: '/enrollments', label: 'Enrollments' },
    { path: '/grades', label: 'Grades' },
    { path: '/invoices', label: 'Invoices' },
    { path: '/payments', label: 'Payments' },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      {user ? (
        <header className="border-b border-surface-muted bg-surface/80 backdrop-blur sticky top-0 z-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <Link to="/" className="flex items-center gap-2 font-semibold text-brand">
                <span className="text-xl">School Portals</span>
              </Link>
              <nav className="flex items-center gap-4">
                {navItems.map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      location.pathname === item.path
                        ? 'bg-brand text-brand-fg'
                        : 'text-surface-muted hover:text-surface-fg'
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
                <Button variant="ghost" size="sm" onClick={handleLogout}>
                  Sign out
                </Button>
              </nav>
            </div>
          </div>
        </header>
      ) : null}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
}

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const navigate = useNavigate();

  if (!user) {
    navigate('/login', { replace: true });
    return null;
  }
  return <>{children}</>;
}
