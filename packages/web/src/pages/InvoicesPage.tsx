import { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { Card, CardHeader, CardTitle } from '../components/Card';
import { Input } from '../components/Input';
import { Button } from '../components/Button';

interface Invoice {
  id: string;
  invoiceNo: string;
  studentId: string;
  studentEmail: string;
  studentAdmissionNo: string;
  description: string;
  amount: number;
  currency: string;
  status: string;
  dueDate: string;
  createdAt: string;
}

export function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ studentId: '', description: '', amount: '', dueDate: '' });
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    loadInvoices();
  }, []);

  const loadInvoices = async () => {
    try {
      const data = await api.get<{ items: Invoice[] }>('/invoices');
      setInvoices(data.items);
    } catch {
      setError('Failed to load invoices.');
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
      await api.post('/invoices', {
        studentId: form.studentId,
        description: form.description,
        amount: Number(form.amount),
        dueDate: form.dueDate,
      });
      setShowForm(false);
      setForm({ studentId: '', description: '', amount: '', dueDate: '' });
      await loadInvoices();
    } catch (err) {
      if (err instanceof Error && 'code' in err) {
        const apiErr = err as { code: string; message: string; details?: Array<{ field?: string; message: string }> };
        if (apiErr.details?.length) {
          setError(apiErr.details[0]!.message);
        } else {
          setError(apiErr.message);
        }
      } else {
        setError('Failed to create invoice.');
      }
    } finally {
      setCreating(false);
    }
  };

  const handleVoid = async (id: string) => {
    if (!confirm('Void this invoice?')) return;
    try {
      await api.post(`/invoices/${id}/void`);
      await loadInvoices();
    } catch {
      setError('Failed to void invoice.');
    }
  };

  const statusColor = (status: string) => {
    switch (status) {
      case 'paid': return 'bg-success/10 text-success';
      case 'partially_paid': return 'bg-warning/10 text-warning';
      case 'overdue': return 'bg-danger/10 text-danger';
      case 'voided': return 'bg-surface-muted text-surface-muted';
      default: return 'bg-brand/10 text-brand';
    }
  };

  if (loading) return <div className="text-center py-20">Loading invoices...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-surface-fg">Invoices</h1>
          <p className="text-surface-muted">Manage student fees and invoices.</p>
        </div>
        <Button variant="primary" onClick={() => setShowForm(true)}>Create invoice</Button>
      </div>
      {error && <div className="mb-4 p-3 rounded-lg bg-danger/10 border border-danger/20 text-danger text-sm">{error}</div>}
      <Card>
        <CardHeader>
          <CardTitle>Invoices</CardTitle>
        </CardHeader>
        {invoices.length === 0 ? (
          <p className="text-surface-muted text-center py-8">No invoices found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-surface-muted text-sm">
                  <th className="pb-3 font-semibold text-surface-muted">Invoice No</th>
                  <th className="pb-3 font-semibold text-surface-muted">Student</th>
                  <th className="pb-3 font-semibold text-surface-muted">Admission No</th>
                  <th className="pb-3 font-semibold text-surface-muted">Description</th>
                  <th className="pb-3 font-semibold text-surface-muted">Amount (KES)</th>
                  <th className="pb-3 font-semibold text-surface-muted">Due Date</th>
                  <th className="pb-3 font-semibold text-surface-muted">Status</th>
                  <th className="pb-3 font-semibold text-surface-muted text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-muted">
                {invoices.map((i) => (
                  <tr key={i.id} className="hover:bg-surface-alt/50">
                    <td className="py-4 text-surface-fg font-mono">{i.invoiceNo}</td>
                    <td className="py-4 text-surface-fg">{i.studentEmail}</td>
                    <td className="py-4 text-surface-fg font-mono">{i.studentAdmissionNo}</td>
                    <td className="py-4 text-surface-fg">{i.description}</td>
                    <td className="py-4 text-surface-fg">{i.amount.toFixed(2)}</td>
                    <td className="py-4 text-surface-fg">{new Date(i.dueDate).toLocaleDateString()}</td>
                    <td className="py-4">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${statusColor(i.status)}`}>
                        {i.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-4 text-right">
                      {i.status === 'unpaid' && (
                        <Button variant="danger" size="sm" onClick={() => handleVoid(i.id)}>
                          Void
                        </Button>
                      )}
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
            <CardTitle>Create invoice</CardTitle>
          </CardHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input label="Student ID" name="studentId" type="text" value={form.studentId} onChange={handleChange} required />
            <Input label="Description" name="description" type="text" value={form.description} onChange={handleChange} required />
            <Input label="Amount (KES)" name="amount" type="number" value={form.amount} onChange={handleChange} required />
            <Input label="Due Date" name="dueDate" type="datetime-local" value={form.dueDate} onChange={handleChange} required />
            <Button type="submit" variant="primary" disabled={creating}>
              {creating ? 'Creating...' : 'Create invoice'}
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
