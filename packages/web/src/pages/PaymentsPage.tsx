import { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { Card, CardHeader, CardTitle } from '../components/Card';
import { Input } from '../components/Input';
import { Button } from '../components/Button';

interface Payment {
  id: string;
  invoiceId: string;
  invoiceNo: string;
  amount: number;
  currency: string;
  method: string;
  reference?: string | null;
  status: string;
  paidAt?: string | null;
  createdAt: string;
}

export function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [recording, setRecording] = useState(false);
  const [form, setForm] = useState({ invoiceId: '', amount: '', method: 'cash', reference: '' });
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    loadPayments();
  }, []);

  const loadPayments = async () => {
    try {
      const data = await api.get<{ items: Payment[] }>('/payments');
      setPayments(data.items);
    } catch {
      setError('Failed to load payments.');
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
    setRecording(true);
    try {
      await api.post('/payments', {
        invoiceId: form.invoiceId,
        amount: Number(form.amount),
        method: form.method,
        reference: form.reference || undefined,
      });
      setShowForm(false);
      setForm({ invoiceId: '', amount: '', method: 'cash', reference: '' });
      await loadPayments();
    } catch (err) {
      if (err instanceof Error && 'code' in err) {
        const apiErr = err as { code: string; message: string; details?: Array<{ field?: string; message: string }> };
        if (apiErr.details?.length) {
          setError(apiErr.details[0]!.message);
        } else {
          setError(apiErr.message);
        }
      } else {
        setError('Failed to record payment.');
      }
    } finally {
      setRecording(false);
    }
  };

  const handleComplete = async (id: string) => {
    if (!confirm('Mark this payment as completed?')) return;
    try {
      await api.post(`/payments/${id}/complete`);
      await loadPayments();
    } catch {
      setError('Failed to complete payment.');
    }
  };

  const handleFail = async (id: string) => {
    if (!confirm('Mark this payment as failed?')) return;
    try {
      await api.post(`/payments/${id}/fail`);
      await loadPayments();
    } catch {
      setError('Failed to fail payment.');
    }
  };

  if (loading) return <div className="text-center py-20">Loading payments...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-surface-fg">Payments</h1>
          <p className="text-surface-muted">Record and track student payments.</p>
        </div>
        <Button variant="primary" onClick={() => setShowForm(true)}>Record payment</Button>
      </div>
      {error && <div className="mb-4 p-3 rounded-lg bg-danger/10 border border-danger/20 text-danger text-sm">{error}</div>}
      <Card>
        <CardHeader>
          <CardTitle>Payments</CardTitle>
        </CardHeader>
        {payments.length === 0 ? (
          <p className="text-surface-muted text-center py-8">No payments found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-surface-muted text-sm">
                  <th className="pb-3 font-semibold text-surface-muted">Invoice</th>
                  <th className="pb-3 font-semibold text-surface-muted">Amount (KES)</th>
                  <th className="pb-3 font-semibold text-surface-muted">Method</th>
                  <th className="pb-3 font-semibold text-surface-muted">Reference</th>
                  <th className="pb-3 font-semibold text-surface-muted">Status</th>
                  <th className="pb-3 font-semibold text-surface-muted text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-muted">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-surface-alt/50">
                    <td className="py-4 text-surface-fg font-mono">{p.invoiceNo}</td>
                    <td className="py-4 text-surface-fg">{p.amount.toFixed(2)}</td>
                    <td className="py-4 text-surface-fg capitalize">{p.method}</td>
                    <td className="py-4 text-surface-fg">{p.reference || '—'}</td>
                    <td className="py-4">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        p.status === 'completed'
                          ? 'bg-success/10 text-success'
                          : p.status === 'failed'
                            ? 'bg-danger/10 text-danger'
                            : 'bg-brand/10 text-brand'
                      }`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="py-4 text-right">
                      {p.status === 'pending' && (
                        <>
                          <Button variant="primary" size="sm" onClick={() => handleComplete(p.id)} className="mr-2">
                            Complete
                          </Button>
                          <Button variant="danger" size="sm" onClick={() => handleFail(p.id)}>
                            Fail
                          </Button>
                        </>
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
            <CardTitle>Record payment</CardTitle>
          </CardHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input label="Invoice ID" name="invoiceId" type="text" value={form.invoiceId} onChange={handleChange} required />
            <Input label="Amount (KES)" name="amount" type="number" value={form.amount} onChange={handleChange} required />
            <div className="mb-4">
              <label className="block text-sm font-medium text-surface-fg mb-1">Method</label>
              <select
                name="method"
                value={form.method}
                onChange={handleChange}
                className="w-full rounded-lg border border-surface-muted bg-surface px-3 py-2 text-sm text-surface-fg focus:outline-none focus:ring-2 focus:ring-brand"
              >
                <option value="cash">Cash</option>
                <option value="mpesa">M-Pesa</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="card">Card</option>
              </select>
            </div>
            <Input label="Reference (optional)" name="reference" type="text" value={form.reference} onChange={handleChange} placeholder="M-Pesa receipt no." />
            <Button type="submit" variant="primary" disabled={recording}>
              {recording ? 'Recording...' : 'Record payment'}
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
