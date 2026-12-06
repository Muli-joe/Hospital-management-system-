import { useCallback, useEffect, useState } from 'react';
import StatusBadge from '../../components/StatusBadge';
import { getAdminMetrics, getAdminPayments } from '../../api/admin';
import { formatDateTime, formatKES } from '../../utils/domain';

const STATUS_ORDER = ['OPEN', 'IN_PROGRESS', 'PHYSICAL_VISIT_RECOMMENDED', 'COMPLETED', 'CANCELLED'];
const STATUS_LABELS = {
  OPEN: 'Open',
  IN_PROGRESS: 'In progress',
  PHYSICAL_VISIT_RECOMMENDED: 'Physical visit recommended',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};
const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'PAID', label: 'Paid' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'FAILED', label: 'Failed' },
];

function StatCard({ label, value, tone = 'teal' }) {
  const tones = {
    teal: 'bg-teal-50 text-teal-800',
    emerald: 'bg-emerald-50 text-emerald-800',
    amber: 'bg-amber-50 text-amber-900',
    rose: 'bg-rose-50 text-rose-800',
  };
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-600">{label}</p>
      <p className={`mt-2 inline-flex rounded-lg px-2 py-1 text-xl font-bold ${tones[tone]}`}>{value}</p>
    </div>
  );
}

export default function AdminPaymentsPage() {
  const [filter, setFilter] = useState('all');

  const [payments, setPayments] = useState([]);
  const [paymentsLoading, setPaymentsLoading] = useState(true);
  const [paymentsError, setPaymentsError] = useState('');

  const [metrics, setMetrics] = useState(null);
  const [metricsLoading, setMetricsLoading] = useState(true);
  const [metricsError, setMetricsError] = useState('');

  const loadPayments = useCallback(async () => {
    setPaymentsLoading(true);
    setPaymentsError('');
    try {
      const { data } = await getAdminPayments(filter === 'all' ? undefined : filter);
      setPayments(data);
    } catch (err) {
      setPayments([]);
      setPaymentsError(err?.message || 'Could not load payments.');
    } finally {
      setPaymentsLoading(false);
    }
  }, [filter]);

  const loadMetrics = useCallback(async () => {
    setMetricsLoading(true);
    setMetricsError('');
    try {
      const { data } = await getAdminMetrics();
      setMetrics(data);
    } catch (err) {
      setMetrics(null);
      setMetricsError(err?.message || 'Could not load the summary.');
    } finally {
      setMetricsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  useEffect(() => {
    loadMetrics();
  }, [loadMetrics]);

  const refresh = () => {
    loadPayments();
    loadMetrics();
  };

  const busy = paymentsLoading || metricsLoading;
  const pay = metrics?.payments;
  const esc = metrics?.escalations;
  const dash = (value) => (metricsLoading || !metrics ? '-' : value);

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-blue-900 sm:text-3xl">Payment overview</h1>
            <p className="mt-1 text-sm text-slate-700">Audit consultation payments and see how many cases need a physical visit.</p>
          </div>
          <button
            type="button"
            onClick={refresh}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:opacity-60"
          >
            {busy ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>

        {/* Payment totals */}
        {metricsError && (
          <div role="alert" className="mt-6 flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900">
            <span>{metricsError}</span>
            <button type="button" onClick={loadMetrics} className="font-medium underline">
              Try again
            </button>
          </div>
        )}

        <section className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-5" aria-label="Payment totals">
          <StatCard label="Total payments" value={dash(pay?.totalCount)} tone="teal" />
          <StatCard label="Paid" value={dash(pay?.byStatus.PAID.count)} tone="emerald" />
          <StatCard label="Pending" value={dash(pay?.byStatus.PENDING.count)} tone="amber" />
          <StatCard label="Failed" value={dash(pay?.byStatus.FAILED.count)} tone="rose" />
          <div className="col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-1">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-600">Revenue (paid)</p>
            <p className="mt-2 inline-flex rounded-lg bg-emerald-50 px-2 py-1 text-xl font-bold text-emerald-800">
              {dash(formatKES(pay?.revenue))}
            </p>
          </div>
        </section>

        {/* Escalation metrics */}
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" aria-labelledby="escalation-heading">
          <h2 id="escalation-heading" className="text-lg font-semibold text-blue-900">
            Consultations and physical visits
          </h2>
          {!metricsLoading && metrics && (
            <>
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-amber-900">Physical visit recommended</p>
                  <p className="mt-2 text-3xl font-bold text-amber-900">{esc.currentlyRecommended}</p>
                  <p className="mt-1 text-sm text-amber-900">
                    {esc.ratePercent}% of {metrics.consultations.total} consultation{metrics.consultations.total === 1 ? '' : 's'}
                  </p>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Consultations by status</h3>
                  <dl className="mt-2 space-y-1 text-sm">
                    {STATUS_ORDER.map((s) => (
                      <div key={s} className="flex justify-between gap-3">
                        <dt className="text-slate-800">{STATUS_LABELS[s]}</dt>
                        <dd className="font-semibold text-slate-900">{metrics.consultations.byStatus[s] ?? 0}</dd>
                      </div>
                    ))}
                  </dl>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Physical visits by department</h3>
                  {esc.byDepartment.length === 0 ? (
                    <p className="mt-2 text-sm text-slate-700">None at the moment.</p>
                  ) : (
                    <ul className="mt-2 space-y-1 text-sm">
                      {esc.byDepartment.map((d) => (
                        <li key={d.departmentId} className="flex justify-between gap-3">
                          <span className="text-slate-800">{d.name}</span>
                          <span className="font-semibold text-slate-900">{d.count}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
              <p className="mt-4 text-xs text-slate-600">
                Counts cases currently marked "physical visit recommended". A case that is completed afterwards is no longer counted here.
              </p>
            </>
          )}
          {metricsLoading && <p role="status" className="mt-4 text-sm text-slate-700">Loading summary...</p>}
        </section>

        {/* Payment list */}
        <section className="mt-8" aria-labelledby="payments-heading">
          <h2 id="payments-heading" className="sr-only">
            Payments
          </h2>
          <div className="flex gap-1 border-b border-slate-200" role="group" aria-label="Payment filter">
            {FILTERS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                aria-pressed={filter === tab.key}
                onClick={() => setFilter(tab.key)}
                className={`rounded-t-lg border-b-2 px-4 py-2.5 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500 ${
                  filter === tab.key ? 'border-teal-600 text-teal-800' : 'border-transparent text-slate-700 hover:border-slate-300 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {paymentsLoading && (
            <div className="mt-4 space-y-3" role="status" aria-label="Loading payments">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="h-12 rounded bg-slate-100" />
                </div>
              ))}
            </div>
          )}

          {!paymentsLoading && paymentsError && (
            <div role="alert" className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 p-4">
              <p className="text-sm font-medium text-rose-900">{paymentsError}</p>
              <button
                type="button"
                onClick={loadPayments}
                className="mt-3 rounded-xl border border-rose-300 bg-white px-3 py-1.5 text-sm font-medium text-rose-800 hover:bg-rose-100 focus:outline-none focus:ring-2 focus:ring-rose-500"
              >
                Try again
              </button>
            </div>
          )}

          {!paymentsLoading && !paymentsError && payments.length === 0 && (
            <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center shadow-sm">
              <h3 className="text-base font-semibold text-blue-900">
                {filter === 'all' ? 'No payments yet' : `No ${filter.toLowerCase()} payments`}
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                {filter === 'all'
                  ? 'Payments appear here once patients start paying for consultations.'
                  : 'There are no payments with this status at the moment.'}
              </p>
            </div>
          )}

          {!paymentsLoading && !paymentsError && payments.length > 0 && (
            <>
              <ul className="mt-4 space-y-3">
                {payments.map((p) => (
                  <li key={p.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md sm:p-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate text-sm font-semibold text-slate-900">{p.departmentName}</h3>
                          <StatusBadge status={p.status} />
                        </div>
                        <p className="mt-1 truncate text-sm text-slate-800">
                          Patient: {p.patientName} &middot; Doctor: {p.doctorName || 'Unassigned'}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-700">
                          Consultation <span className="font-mono">{p.consultationId}</span> ({STATUS_LABELS[p.consultationStatus] || p.consultationStatus}) &middot;{' '}
                          {formatDateTime(p.createdAt)}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600">
                          Reference <span className="font-mono">{p.reference}</span>
                        </p>
                      </div>
                      <p className="text-lg font-bold text-slate-900">{formatKES(p.amount)}</p>
                    </div>
                  </li>
                ))}
              </ul>
              {payments.length >= 200 && (
                <p className="mt-3 text-xs text-slate-600">Showing the latest 200 payments.</p>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
