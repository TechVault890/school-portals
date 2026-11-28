import { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { Card, CardHeader, CardTitle } from '../components/Card';
import { Input } from '../components/Input';
import { Button } from '../components/Button';

interface Grade {
  id: string;
  enrollmentId: string;
  studentEmail: string;
  studentAdmissionNo: string;
  courseCode: string;
  courseName: string;
  assessment: string;
  score: number;
  maxScore: number;
  percentage: number;
  recordedAt: string;
}

export function GradesPage() {
  const [grades, setGrades] = useState<Grade[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ enrollmentId: '', assessment: '', score: '', maxScore: '100' });
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    loadGrades();
  }, []);

  const loadGrades = async () => {
    try {
      const data = await api.get<{ items: Grade[] }>('/grades');
      setGrades(data.items);
    } catch {
      setError('Failed to load grades.');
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
      await api.post('/grades', {
        enrollmentId: form.enrollmentId,
        assessment: form.assessment,
        score: Number(form.score),
        maxScore: Number(form.maxScore),
      });
      setShowForm(false);
      setForm({ enrollmentId: '', assessment: '', score: '', maxScore: '100' });
      await loadGrades();
    } catch (err) {
      if (err instanceof Error && 'code' in err) {
        const apiErr = err as { code: string; message: string; details?: Array<{ field?: string; message: string }> };
        if (apiErr.details?.length) {
          setError(apiErr.details[0]!.message);
        } else {
          setError(apiErr.message);
        }
      } else {
        setError('Failed to record grade.');
      }
    } finally {
      setCreating(false);
    }
  };

  if (loading) return <div className="text-center py-20">Loading grades...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-surface-fg">Grades</h1>
          <p className="text-surface-muted">Record and view student grades.</p>
        </div>
        <Button variant="primary" onClick={() => setShowForm(true)}>Record grade</Button>
      </div>
      {error && <div className="mb-4 p-3 rounded-lg bg-danger/10 border border-danger/20 text-danger text-sm">{error}</div>}
      <Card>
        <CardHeader>
          <CardTitle>Grades</CardTitle>
        </CardHeader>
        {grades.length === 0 ? (
          <p className="text-surface-muted text-center py-8">No grades found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-surface-muted text-sm">
                  <th className="pb-3 font-semibold text-surface-muted">Student</th>
                  <th className="pb-3 font-semibold text-surface-muted">Admission No</th>
                  <th className="pb-3 font-semibold text-surface-muted">Course</th>
                  <th className="pb-3 font-semibold text-surface-muted">Assessment</th>
                  <th className="pb-3 font-semibold text-surface-muted">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-muted">
                {grades.map((g) => (
                  <tr key={g.id} className="hover:bg-surface-alt/50">
                    <td className="py-4 text-surface-fg">{g.studentEmail}</td>
                    <td className="py-4 text-surface-fg font-mono">{g.studentAdmissionNo}</td>
                    <td className="py-4 text-surface-fg">{g.courseCode}</td>
                    <td className="py-4 text-surface-fg">{g.assessment}</td>
                    <td className="py-4 text-surface-fg font-mono">
                      {g.score} / {g.maxScore} ({g.percentage.toFixed(0)}%)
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
            <CardTitle>Record grade</CardTitle>
          </CardHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input label="Enrollment ID" name="enrollmentId" type="text" value={form.enrollmentId} onChange={handleChange} required />
            <Input label="Assessment" name="assessment" type="text" value={form.assessment} onChange={handleChange} placeholder="CAT 1" required />
            <Input label="Score" name="score" type="number" value={form.score} onChange={handleChange} required />
            <Input label="Max Score" name="maxScore" type="number" value={form.maxScore} onChange={handleChange} required />
            <Button type="submit" variant="primary" disabled={creating}>
              {creating ? 'Recording...' : 'Record grade'}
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
