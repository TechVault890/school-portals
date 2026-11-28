import { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { Card, CardHeader, CardTitle } from '../components/Card';
import { Input } from '../components/Input';
import { Button } from '../components/Button';

interface Tenant {
  id: string;
  slug: string;
  name: string;
  status: string;
  locale: string;
  timezone: string;
}

export function TenantsPage() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: '', slug: '', legalName: '' });
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    loadTenants();
  }, []);

  const loadTenants = async () => {
    try {
      const data = await api.get<Tenant[]>('/tenants/current');
      setTenants(Array.isArray(data) ? data : [data]);
    } catch {
      setError('Failed to load tenants.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setCreating(true);
    try {
      await api.post('/tenants', {
        name: form.name,
        slug: form.slug,
        legalName: form.legalName || undefined,
      });
      setShowForm(false);
      setForm({ name: '', slug: '', legalName: '' });
      await loadTenants();
    } catch (err) {
      if (err instanceof Error && 'code' in err) {
        const apiErr = err as { code: string; message: string; details?: Array<{ field?: string; message: string }> };
        if (apiErr.details?.length) {
          setError(apiErr.details[0]!.message);
        } else {
          setError(apiErr.message);
        }
      } else {
        setError('Failed to create tenant.');
      }
    } finally {
      setCreating(false);
    }
  };

  if (loading) return <div className="text-center py-20">Loading tenants...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-surface-fg">Tenants</h1>
          <p className="text-surface-muted">Manage your college tenants.</p>
        </div>
        <Button variant="primary" onClick={() => setShowForm(true)}>Add tenant</Button>
      </div>
      {error && <div className="mb-4 p-3 rounded-lg bg-danger/10 border border-danger/20 text-danger text-sm">{error}</div>}
      <Card>
        <CardHeader>
          <CardTitle>Your tenants</CardTitle>
        </CardHeader>
        {tenants.length === 0 ? (
          <p className="text-surface-muted text-center py-8">No tenants found.</p>
        ) : (
          <ul className="divide-y divide-surface-muted">
            {tenants.map((t) => (
              <li key={t.id} className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-surface-fg">{t.name}</h3>
                    <p className="text-sm text-surface-muted">{t.slug}</p>
                  </div>
                  <span className="px-2 py-1 rounded text-xs font-medium bg-brand/10 text-brand">
                    {t.status}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
      {showForm && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Create tenant</CardTitle>
          </CardHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input label="Name" name="name" type="text" value={form.name} onChange={handleChange} required />
            <Input label="Slug" name="slug" type="text" value={form.slug} onChange={handleChange} placeholder="demo-college" required />
            <Input label="Legal name" name="legalName" type="text" value={form.legalName} onChange={handleChange} />
            <Button type="submit" variant="primary" disabled={creating}>
              {creating ? 'Creating...' : 'Create tenant'}
            </Button>
            <Button variant="ghost" type="button" onClick={() => setShowForm(false)} className="ml-2">
              Cancel
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}
