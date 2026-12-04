import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getAdminPayments } from '../../api/mockData';
import { asList, formatDateTime, formatKES, paymentMeta } from '../../utils/domain';

function StatusBadge({ meta }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${meta.badge}`}>
      {meta.label}
    </span>
  );
}

function StatCard({ label, value, tone = 'blue' }) {
  const tones = {
    blue: 'bg-blue-50 text-blue-700',
    amber: 'bg-amber-50 text-amber-800',
    green: 'bg-green-50 text-green-700',
    red: 'bg-red-50 text-red-700',
  };
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</p>
      <p className={`mt-2 inline-flex rounded-lg px-2 py-1 text-xl font-bold ${tones[tone]}`}>{value}</p>
    </div>
  );
}

function ListSkeleton({ rows = 5 }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="animate-pulse rounded-lg border border-gray-200 bg-white p-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1 space-y-2">
              <div className="h-4 w-1/3 rounded bg-gray-200" />
              <div className="h-3 w-1/2 rounded bg-gray-100" />
            </div>
            <div className="h-8 w-24 rounded bg-gray-200" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function AdminPaymentsPage() {
  const { user } = useAuth();

  const [payments, setPayments] = useState([]);
  const [notice, setNotice] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'PAID' | 'PENDING' | 'FAILED'

  const loadPayments = useCallback(async () => {
    setIsLoading(true);
    setError('');
    setNotice(null);
    try {
      const { data, notice: fallbackNotice } = await getAdminPayments();
      setPayments(asList(data, 'payments'));
      setNotice(fallbackNotice);
    } catch (err) {
      setError(err?.message || 'Could not load payments.');
      setPayments([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const filteredPayments = useMemo(() => {
    if (filter === 'all') return payments;
    return payments.filter((p) => p.status === filter);
  }, [payments, filter]);

  const stats = useMemo(() => {
    const paid = payments.filter((p) => p.status === 'PAID');
    const pending = payments.filter((p) => p.status === 'PENDING');
    const failed = payments.filter((p) => p.status === 'FAILED');
    const totalRevenue = paid.reduce((sum, p) => sum + (p.amount || 0), 0);
    return {
      total: payments.length,
      paid: paid.length,
      pending: pending.length,
      failed: failed.length,
      totalRevenue,
    };
  }, [payments]);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Payment overview</h1>
            <p className="mt-1 text-sm text-gray-600">
              Track all consultation payments across the platform.
            </p>
          </div>
          <button
            type="button"
            onClick={loadPayments}
            disabled={isLoading}
            className="inline-flex items-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-60"
          >
            {isLoading ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>

        {/* Demo / fallback notice */}
        {notice && (
          <div className="mt-5 rounded-md border border-purple-200 bg-purple-50 p-3 text-sm text-purple-800">
            {notice}
          </div>
        )}

        {/* Stats */}
        <section className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
          <StatCard label="Total payments" value={isLoading ? '—' : stats.total} tone="blue" />
          <StatCard label="Paid" value={isLoading ? '—' : stats.paid} tone="green" />
          <StatCard label="Pending" value={isLoading ? '—' : stats.pending} tone="amber" />
          <StatCard label="Failed" value={isLoading ? '—' : stats.failed} tone="red" />
          <div className="col-span-2 rounded-lg border border-gray-200 bg-white p-4 lg:col-span-1">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Total revenue</p>
            <p className="mt-2 inline-flex rounded-lg bg-green-50 px-2 py-1 text-xl font-bold text-green-700">
              {isLoading ? '—' : formatKES(stats.totalRevenue)}
            </p>
          </div>
        </section>

        {/* Filter tabs */}
        <section className="mt-8">
          <div className="flex gap-2 border-b border-gray-200">
            {[
              { key: 'all', label: 'All' },
              { key: 'PAID', label: 'Paid' },
              { key: 'PENDING', label: 'Pending' },
              { key: 'FAILED', label: 'Failed' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
                  filter === tab.key
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-600 hover:border-gray-300 hover:text-gray-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Error */}
          {error && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4">
              <p className="text-sm font-medium text-red-900">{error}</p>
              <button
                type="button"
                onClick={loadPayments}
                className="mt-3 rounded-md border border-red-300 bg-white px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-100"
              >
                Try again
              </button>
            </div>
          )}

          {/* Loading */}
          {isLoading && (
            <div className="mt-4">
              <ListSkeleton rows={5} />
            </div>
          )}

          {/* Empty */}
          {!isLoading && !error && filteredPayments.length === 0 && (
            <div className="mt-4 rounded-lg border border-dashed border-gray-300 bg-white p-10 text-center">
              <h3 className="text-base font-semibold text-gray-900">
                {filter === 'all' ? 'No payments yet' : `No ${filter.toLowerCase()} payments`}
              </h3>
              <p className="mt-1 text-sm text-gray-600">
                {filter === 'all'
                  ? 'Payments will appear here once patients start consultations.'
                  : `There are no ${filter.toLowerCase()} payments at the moment.`}
              </p>
            </div>
          )}

          {/* List */}
          {!isLoading && !error && filteredPayments.length > 0 && (
            <ul className="mt-4 space-y-3">
              {filteredPayments.map((payment) => (
                <li
                  key={payment.id}
                  className="rounded-lg border border-gray-200 bg-white p-4 transition-shadow hover:shadow-sm"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-sm font-semibold text-gray-900">
                          {payment.departmentName || 'Consultation'}
                        </h3>
                        <StatusBadge meta={paymentMeta(payment.status)} />
                      </div>
                      <p className="mt-1 truncate text-sm text-gray-600">
                        Patient: {payment.patientName} · Doctor: {payment.doctorName || 'Unassigned'}
                      </p>
                      <p className="mt-0.5 text-xs text-gray-500">
                        {formatKES(payment.amount)} · Ref{' '}
                        <span className="font-mono">{payment.consultationId}</span> ·{' '}
                        {formatDateTime(payment.createdAt)}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}