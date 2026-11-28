import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import { Card, CardHeader, CardTitle } from '../components/Card';
import { Input } from '../components/Input';
import { Button } from '../components/Button';

interface LoginFormData {
  email: string;
  password: string;
  tenantSlug: string;
}

export function LoginPage() {
  const [form, setForm] = useState<LoginFormData>({ email: '', password: '', tenantSlug: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await api.post<{
        accessToken: string;
        user: { id: string; email: string; role: string };
        tenantId: string;
      }>('/auth/login', {
        email: form.email,
        password: form.password,
        tenantSlug: form.tenantSlug,
      });
      login(data.accessToken, {
        id: data.user.id,
        email: data.user.email,
        role: data.user.role,
        tenantId: data.tenantId,
      });
      navigate('/tenants', { replace: true });
    } catch (err) {
      if (err instanceof Error && 'code' in err) {
        const apiErr = err as { code: string; message: string; details?: Array<{ field?: string; message: string }> };
        if (apiErr.details?.length) {
          setError(apiErr.details[0]!.message);
        } else {
          setError(apiErr.message);
        }
      } else {
        setError('Login failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-muted px-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-center">Sign in</CardTitle>
        </CardHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="Email" name="email" type="email" value={form.email} onChange={handleChange} required />
          <Input label="Password" name="password" type="password" value={form.password} onChange={handleChange} required />
          <Input label="Tenant slug" name="tenantSlug" type="text" value={form.tenantSlug} onChange={handleChange} placeholder="demo" required />
          {error && <p className="text-sm text-danger">{error}</p>}
          <Button type="submit" variant="primary" className="w-full" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign in'}
          </Button>
        </form>
        <p className="mt-4 text-sm text-center text-surface-muted">
          Don't have an account?{' '}
          <Link to="/register" className="text-brand hover:underline">
            Create one
          </Link>
        </p>
      </Card>
    </div>
  );
}
