import { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { Card, CardHeader, CardTitle } from '../components/Card';
import { Input } from '../components/Input';
import { Button } from '../components/Button';

interface Enrollment {
  id: string;
  studentId: string;
  studentEmail: string;
  studentAdmissionNo: string;
  courseId: string;
  courseCode: string;
  courseName: string;
  status: string;
  enrolledAt: string;
}

export function EnrollmentsPage() {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ studentId: '', courseId: '' });
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    loadEnrollments();
  }, []);

  const loadEnrollments = async () => {
    try {
      const data = await api.get<{ items: Enrollment[] }>('/enrollments');
      setEnrollments(data.items);
    } catch {
      setError('Failed to load enrollments.');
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
      await api.post('/enrollments', {
        studentId: form.studentId,
        courseId: form.courseId,
      });
      setShowForm(false);
      setForm({ studentId: '', courseId: '' });
      await loadEnrollments();
    } catch (err) {
      if (err instanceof Error && 'code' in err) {
        const apiErr = err as { code: string; message: string; details?: Array<{ field?: string; message: string }> };
        if (apiErr.details?.length) {
          setError(apiErr.details[0]!.message);
        } else {
          setError(apiErr.message);
        }
      } else {
        setError('Failed to create enrollment.');
      }
    } finally {
      setCreating(false);
    }
  };

  if (loading) return <div className="text-center py-20">Loading enrollments...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-surface-fg">Enrollments</h1>
          <p className="text-surface-muted">Enroll students in courses.</p>
        </div>
        <Button variant="primary" onClick={() => setShowForm(true)}>Enroll student</Button>
      </div>
      {error && <div className="mb-4 p-3 rounded-lg bg-danger/10 border border-danger/20 text-danger text-sm">{error}</div>}
      <Card>
        <CardHeader>
          <CardTitle>Enrollments</CardTitle>
        </CardHeader>
        {enrollments.length === 0 ? (
          <p className="text-surface-muted text-center py-8">No enrollments found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-surface-muted text-sm">
                  <th className="pb-3 font-semibold text-surface-muted">Student</th>
                  <th className="pb-3 font-semibold text-surface-muted">Admission No</th>
                  <th className="pb-3 font-semibold text-surface-muted">Course</th>
                  <th className="pb-3 font-semibold text-surface-muted">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-muted">
                {enrollments.map((e) => (
                  <tr key={e.id} className="hover:bg-surface-alt/50">
                    <td className="py-4 text-surface-fg">{e.studentEmail}</td>
                    <td className="py-4 text-surface-fg font-mono">{e.studentAdmissionNo}</td>
                    <td className="py-4 text-surface-fg">{e.courseCode} - {e.courseName}</td>
                    <td className="py-4 text-surface-fg capitalize">{e.status}</td>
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
            <CardTitle>Enroll student</CardTitle>
          </CardHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input label="Student ID" name="studentId" type="text" value={form.studentId} onChange={handleChange} required />
            <Input label="Course ID" name="courseId" type="text" value={form.courseId} onChange={handleChange} required />
            <Button type="submit" variant="primary" disabled={creating}>
              {creating ? 'Enrolling...' : 'Enroll'}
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
