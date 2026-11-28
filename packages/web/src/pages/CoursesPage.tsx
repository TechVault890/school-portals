import { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { Card, CardHeader, CardTitle } from '../components/Card';
import { Input } from '../components/Input';
import { Button } from '../components/Button';

interface Course {
  id: string;
  code: string;
  name: string;
  credits: number;
  lecturerId?: string | null;
  lecturerEmail?: string | null;
  status: string;
  createdAt: string;
}

export function CoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ code: '', name: '', credits: '3', lecturerId: '', status: 'active' });
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    loadCourses();
  }, []);

  const loadCourses = async () => {
    try {
      const data = await api.get<{ items: Course[] }>('/courses');
      setCourses(data.items);
    } catch {
      setError('Failed to load courses.');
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
    setCreating(true);
    try {
      await api.post('/courses', {
        code: form.code,
        name: form.name,
        credits: Number(form.credits),
        lecturerId: form.lecturerId || undefined,
        status: form.status,
      });
      setShowForm(false);
      setForm({ code: '', name: '', credits: '3', lecturerId: '', status: 'active' });
      await loadCourses();
    } catch (err) {
      if (err instanceof Error && 'code' in err) {
        const apiErr = err as { code: string; message: string; details?: Array<{ field?: string; message: string }> };
        if (apiErr.details?.length) {
          setError(apiErr.details[0]!.message);
        } else {
          setError(apiErr.message);
        }
      } else {
        setError('Failed to create course.');
      }
    } finally {
      setCreating(false);
    }
  };

  if (loading) return <div className="text-center py-20">Loading courses...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-surface-fg">Courses</h1>
          <p className="text-surface-muted">Manage course offerings.</p>
        </div>
        <Button variant="primary" onClick={() => setShowForm(true)}>Add course</Button>
      </div>
      {error && <div className="mb-4 p-3 rounded-lg bg-danger/10 border border-danger/20 text-danger text-sm">{error}</div>}
      <Card>
        <CardHeader>
          <CardTitle>Courses</CardTitle>
        </CardHeader>
        {courses.length === 0 ? (
          <p className="text-surface-muted text-center py-8">No courses found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-surface-muted text-sm">
                  <th className="pb-3 font-semibold text-surface-muted">Code</th>
                  <th className="pb-3 font-semibold text-surface-muted">Name</th>
                  <th className="pb-3 font-semibold text-surface-muted">Credits</th>
                  <th className="pb-3 font-semibold text-surface-muted">Lecturer</th>
                  <th className="pb-3 font-semibold text-surface-muted">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-muted">
                {courses.map((c) => (
                  <tr key={c.id} className="hover:bg-surface-alt/50">
                    <td className="py-4 text-surface-fg font-mono">{c.code}</td>
                    <td className="py-4 text-surface-fg">{c.name}</td>
                    <td className="py-4 text-surface-fg">{c.credits}</td>
                    <td className="py-4 text-surface-fg">{c.lecturerEmail || '—'}</td>
                    <td className="py-4 text-surface-fg capitalize">{c.status}</td>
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
            <CardTitle>Create course</CardTitle>
          </CardHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input label="Code" name="code" type="text" value={form.code} onChange={handleChange} placeholder="CS101" required />
            <Input label="Name" name="name" type="text" value={form.name} onChange={handleChange} required />
            <Input label="Credits" name="credits" type="number" value={form.credits} onChange={handleChange} required />
            <Input label="Lecturer ID (optional)" name="lecturerId" type="text" value={form.lecturerId} onChange={handleChange} />
            <div className="mb-4">
              <label className="block text-sm font-medium text-surface-fg mb-1">Status</label>
              <select
                name="status"
                value={form.status}
                onChange={handleChange}
                className="w-full rounded-lg border border-surface-muted bg-surface px-3 py-2 text-sm text-surface-fg focus:outline-none focus:ring-2 focus:ring-brand"
              >
                <option value="active">Active</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <Button type="submit" variant="primary" disabled={creating}>
              {creating ? 'Creating...' : 'Create course'}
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
