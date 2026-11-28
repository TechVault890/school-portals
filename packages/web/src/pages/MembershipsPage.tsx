import { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { Card, CardHeader, CardTitle } from '../components/Card';
import { Input } from '../components/Input';
import { Button } from '../components/Button';

interface Membership {
  id: string;
  userId: string;
  email: string;
  role: string;
  status: string;
  title?: string | null;
  createdAt: string;
  userStatus: string;
}

export function MembershipsPage() {
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [inviting, setInviting] = useState(false);
  const [form, setForm] = useState({ email: '', role: 'student' });
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    loadMemberships();
  }, []);

  const loadMemberships = async () => {
    try {
      const data = await api.get<{ items: Membership[] }>('/memberships');
      setMemberships(data.items);
    } catch {
      setError('Failed to load memberships.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const target = e.target as HTMLInputElement | HTMLSelectElement;
    setForm({ ...form, [target.name]: target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInviting(true);
    try {
      await api.post('/memberships', {
        email: form.email,
        role: form.role,
      });
      setShowForm(false);
      setForm({ email: '', role: 'student' });
      await loadMemberships();
    } catch (err) {
      if (err instanceof Error && 'code' in err) {
        const apiErr = err as { code: string; message: string; details?: Array<{ field?: string; message: string }> };
        if (apiErr.details?.length) {
          setError(apiErr.details[0]!.message);
        } else {
          setError(apiErr.message);
        }
      } else {
        setError('Failed to invite member.');
      }
    } finally {
      setInviting(false);
    }
  };

  const handleRevoke = async (id: string) => {
    if (!confirm('Revoke this membership?')) return;
    try {
      await api.del(`/memberships/${id}`);
      await loadMemberships();
    } catch {
      setError('Failed to revoke membership.');
    }
  };

  const roleOptions = [
    { value: 'student', label: 'Student' },
    { value: 'lecturer', label: 'Lecturer / Trainer' },
    { value: 'hod', label: 'Head of Department' },
    { value: 'registrar', label: 'Registrar' },
    { value: 'admissions', label: 'Admissions Officer' },
    { value: 'finance', label: 'Finance / Bursar' },
    { value: 'welfare', label: 'Dean of Students / Welfare' },
    { value: 'librarian', label: 'Librarian' },
    { value: 'college_admin', label: 'College Admin' },
    { value: 'parent', label: 'Parent / Guardian' },
  ];

  if (loading) return <div className="text-center py-20">Loading memberships...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-surface-fg">Memberships</h1>
          <p className="text-surface-muted">Manage tenant members.</p>
        </div>
        <Button variant="primary" onClick={() => setShowForm(true)}>Invite member</Button>
      </div>
      {error && <div className="mb-4 p-3 rounded-lg bg-danger/10 border border-danger/20 text-danger text-sm">{error}</div>}
      <Card>
        <CardHeader>
          <CardTitle>Members</CardTitle>
        </CardHeader>
        {memberships.length === 0 ? (
          <p className="text-surface-muted text-center py-8">No members found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-surface-muted text-sm">
                  <th className="pb-3 font-semibold text-surface-muted">Email</th>
                  <th className="pb-3 font-semibold text-surface-muted">Role</th>
                  <th className="pb-3 font-semibold text-surface-muted">Status</th>
                  <th className="pb-3 font-semibold text-surface-muted text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-muted">
                {memberships.map((m) => (
                  <tr key={m.id} className="hover:bg-surface-alt/50">
                    <td className="py-4 text-surface-fg">{m.email}</td>
                    <td className="py-4 text-surface-fg capitalize">{m.role}</td>
                    <td className="py-4 text-surface-fg capitalize">{m.status}</td>
                    <td className="py-4 text-right">
                      <Button variant="danger" size="sm" onClick={() => handleRevoke(m.id)}>
                        Revoke
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {showForm && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Invite member</CardTitle>
          </CardHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input label="Email" name="email" type="email" value={form.email} onChange={handleChange} required />
            <div className="mb-4">
              <label className="block text-sm font-medium text-surface-fg mb-1">Role</label>
              <select
                name="role"
                value={form.role}
                onChange={handleChange}
                className="w-full rounded-lg border border-surface-muted bg-surface px-3 py-2 text-sm text-surface-fg focus:outline-none focus:ring-2 focus:ring-brand"
              >
                {roleOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <Button type="submit" variant="primary" disabled={inviting}>
              {inviting ? 'Inviting...' : 'Invite member'}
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
