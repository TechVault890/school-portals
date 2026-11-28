import { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { Card, CardHeader, CardTitle } from '../components/Card';
import { Input } from '../components/Input';
import { Button } from '../components/Button';

interface Student {
  id: string;
  userId: string;
  email: string;
  admissionNo: string;
  status: string;
  userStatus: string;
  createdAt: string;
}

export function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ email: '', admissionNo: '' });
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    loadStudents();
  }, []);

  const loadStudents = async () => {
    try {
      const data = await api.get<{ items: Student[] }>('/students');
      setStudents(data.items);
    } catch {
      setError('Failed to load students.');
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
      await api.post('/students', {
        email: form.email,
        admissionNo: form.admissionNo,
      });
      setShowForm(false);
      setForm({ email: '', admissionNo: '' });
      await loadStudents();
    } catch (err) {
      if (err instanceof Error && 'code' in err) {
        const apiErr = err as { code: string; message: string; details?: Array<{ field?: string; message: string }> };
        if (apiErr.details?.length) {
          setError(apiErr.details[0]!.message);
        } else {
          setError(apiErr.message);
        }
      } else {
        setError('Failed to create student.');
      }
    } finally {
      setCreating(false);
    }
  };

  if (loading) return <div className="text-center py-20">Loading students...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-surface-fg">Students</h1>
          <p className="text-surface-muted">Manage student records.</p>
        </div>
        <Button variant="primary" onClick={() => setShowForm(true)}>Add student</Button>
      </div>
      {error && <div className="mb-4 p-3 rounded-lg bg-danger/10 border border-danger/20 text-danger text-sm">{error}</div>}
      <Card>
        <CardHeader>
          <CardTitle>Students</CardTitle>
        </CardHeader>
        {students.length === 0 ? (
          <p className="text-surface-muted text-center py-8">No students found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-surface-muted text-sm">
                  <th className="pb-3 font-semibold text-surface-muted">Admission No</th>
                  <th className="pb-3 font-semibold text-surface-muted">Email</th>
                  <th className="pb-3 font-semibold text-surface-muted">Status</th>
                  <th className="pb-3 font-semibold text-surface-muted">Account Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-muted">
                {students.map((s) => (
                  <tr key={s.id} className="hover:bg-surface-alt/50">
                    <td className="py-4 text-surface-fg font-mono">{s.admissionNo}</td>
                    <td className="py-4 text-surface-fg">{s.email}</td>
                    <td className="py-4 text-surface-fg capitalize">{s.status}</td>
                    <td className="py-4 text-surface-fg capitalize">{s.userStatus}</td>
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
            <CardTitle>Create student</CardTitle>
          </CardHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input label="Email" name="email" type="email" value={form.email} onChange={handleChange} required />
            <Input label="Admission Number" name="admissionNo" type="text" value={form.admissionNo} onChange={handleChange} placeholder="STU001" required />
            <Button type="submit" variant="primary" disabled={creating}>
              {creating ? 'Creating...' : 'Create student'}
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
