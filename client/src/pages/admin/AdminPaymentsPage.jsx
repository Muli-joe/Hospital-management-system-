import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/StatusBadge';
import { getAdminPayments } from '../../api/mockData';
import { asList, formatDateTime, formatKES } from '../../utils/domain';

function StatCard({ label, value, tone = 'teal' }) {
  const tones = {
    teal: 'bg-teal-50 text-teal-700',
    emerald: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-700',
    rose: 'bg-rose-50 text-rose-700',
  };
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`mt-2 inline-flex rounded-lg px-2 py-1 text-xl font-bold ${tones[tone]}`}>
        {value}
      </p>
    </div>
  );
}

function ListSkeleton({ rows = 5 }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1 space-y-2.5">
              <div className="h-4 w-1/3 rounded bg-slate-200" />
              <div className="h-3 w-1/2 rounded bg-slate-100" />
              <div className="h-3 w-2/5 rounded bg-slate-100" />
            </div>
            <div className="h-9 w-24 rounded-xl bg-slate-100" />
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
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-blue-900 sm:text-3xl">Payment overview</h1>
            <p className="mt-1 text-sm text-slate-600">
              Track all consultation payments across the platform.
            </p>
          </div>
          <button
            type="button"
            onClick={loadPayments}
            disabled={isLoading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-60"
          >
            <svg
              className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            {isLoading ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>

        {/* Demo / fallback notice */}
        {notice && (
          <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-teal-200 bg-teal-50 p-3 text-sm text-teal-800">
            <svg className="mt-0.5 h-4 w-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{notice}</span>
          </div>
        )}

        {/* Stats */}
        <section className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
          <StatCard label="Total payments" value={isLoading ? '—' : stats.total} tone="teal" />
          <StatCard label="Paid" value={isLoading ? '—' : stats.paid} tone="emerald" />
          <StatCard label="Pending" value={isLoading ? '—' : stats.pending} tone="amber" />
          <StatCard label="Failed" value={isLoading ? '—' : stats.failed} tone="rose" />
          <div className="col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-1">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Total revenue</p>
            <p className="mt-2 inline-flex rounded-lg bg-emerald-50 px-2 py-1 text-xl font-bold text-emerald-700">
              {isLoading ? '—' : formatKES(stats.totalRevenue)}
            </p>
          </div>
        </section>

        {/* Filter tabs */}
        <section className="mt-8">
          <div className="flex gap-1 border-b border-slate-200">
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
                className={`rounded-t-lg border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                  filter === tab.key
                    ? 'border-teal-600 text-teal-700'
                    : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Error */}
          {error && (
            <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 p-4">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-rose-100">
                  <svg className="h-5 w-5 text-rose-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </span>
                <div className="flex-1">
                  <p className="text-sm font-medium text-rose-900">{error}</p>
                  <button
                    type="button"
                    onClick={loadPayments}
                    className="mt-3 rounded-xl border border-rose-300 bg-white px-3 py-1.5 text-sm font-medium text-rose-700 transition-colors hover:bg-rose-100"
                  >
                    Try again
                  </button>
                </div>
              </div>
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
            <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center shadow-sm">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50">
                <svg className="h-6 w-6 text-teal-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <h3 className="mt-4 text-base font-semibold text-blue-900">
                {filter === 'all' ? 'No payments yet' : `No ${filter.toLowerCase()} payments`}
              </h3>
              <p className="mt-1 text-sm text-slate-600">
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
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md sm:p-5"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-teal-100">
                        <svg className="h-5 w-5 text-teal-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                        </svg>
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate text-sm font-semibold text-slate-900">
                            {payment.departmentName || 'Consultation'}
                          </h3>
                          <StatusBadge status={payment.status} />
                        </div>
                        <p className="mt-1 truncate text-sm text-slate-600">
                          Patient: {payment.patientName} · Doctor: {payment.doctorName || 'Unassigned'}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          <span className="font-medium text-slate-700">{formatKES(payment.amount)}</span> · Ref{' '}
                          <span className="font-mono">{payment.consultationId}</span> ·{' '}
                          {formatDateTime(payment.createdAt)}
                        </p>
                      </div>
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