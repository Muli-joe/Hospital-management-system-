import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getDoctorQueue, updateConsultationStatus } from '../../api/consultations';
import { consultationMeta, formatRelative, isActiveConsultation, isEscalated, paymentMeta } from '../../utils/domain';

function StatusBadge({ meta }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${meta.badge}`}>
      {meta.label}
    </span>
  );
}

function StatCard({ label, value, tone = 'blue' }) {
  const tones = {
    blue: 'bg-blue-50 text-blue-800',
    amber: 'bg-amber-50 text-amber-900',
    green: 'bg-green-50 text-green-800',
    gray: 'bg-gray-100 text-gray-800',
  };
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-gray-600">{label}</p>
      <p className={`mt-2 inline-flex rounded-lg px-2 py-1 text-2xl font-bold ${tones[tone]}`}>{value}</p>
    </div>
  );
}

function ListSkeleton({ rows = 4 }) {
  return (
    <div className="space-y-3" role="status" aria-label="Loading cases">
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

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'unclaimed', label: 'Waiting for a doctor' },
  { key: 'mine', label: 'My cases' },
];

const PAYMENT_FILTERS = [
  { value: '', label: 'All payments' },
  { value: 'PAID', label: 'Paid' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'FAILED', label: 'Failed' },
];

export default function DoctorQueuePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [consultations, setConsultations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [unverified, setUnverified] = useState(false);
  const [tab, setTab] = useState('all');
  const [payment, setPayment] = useState('');
  const [claimingId, setClaimingId] = useState(null);
  const [claimError, setClaimError] = useState('');

  const loadQueue = useCallback(async () => {
    setIsLoading(true);
    setError('');
    setUnverified(false);
    try {
      const { data } = await getDoctorQueue(payment || undefined);
      setConsultations(data);
    } catch (err) {
      const message = err?.message || 'Could not load your queue.';
      if (/not verified/i.test(message)) setUnverified(true);
      else setError(message);
      setConsultations([]);
    } finally {
      setIsLoading(false);
    }
  }, [payment]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const visible = useMemo(() => {
    if (tab === 'unclaimed') return consultations.filter((c) => !c.doctorId);
    if (tab === 'mine') return consultations.filter((c) => c.doctorId === user?.id);
    return consultations;
  }, [consultations, tab, user?.id]);

  const stats = useMemo(
    () => ({
      total: consultations.length,
      unclaimed: consultations.filter((c) => !c.doctorId).length,
      mine: consultations.filter((c) => c.doctorId === user?.id).length,
      escalations: consultations.filter((c) => isEscalated(c.status)).length,
    }),
    [consultations, user?.id],
  );

  // Claiming moves an unassigned OPEN case to IN_PROGRESS and assigns it to this doctor.
  const handleClaim = async (id) => {
    setClaimingId(id);
    setClaimError('');
    try {
      await updateConsultationStatus(id, 'IN_PROGRESS');
      navigate(`/consultations/${id}`);
    } catch (err) {
      setClaimError(err?.message || 'Could not take this case.');
      await loadQueue();
    } finally {
      setClaimingId(null);
    }
  };

  const firstName = user?.name?.split(' ')[0] || 'Doctor';

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Hello, Dr. {firstName}</h1>
            <p className="mt-1 text-sm text-gray-700">Take new cases, chat with patients and issue prescriptions.</p>
          </div>
          <button
            type="button"
            onClick={loadQueue}
            disabled={isLoading}
            className="inline-flex items-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-800 transition-colors hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
          >
            {isLoading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>

        {/* Unverified doctor */}
        {unverified && (
          <div role="status" className="mt-6 rounded-lg border-2 border-amber-300 bg-amber-50 p-5">
            <h2 className="text-base font-semibold text-amber-900">Your account is waiting for approval</h2>
            <p className="mt-1 text-sm text-amber-900">
              An administrator needs to verify your doctor account and assign your department before cases appear here.
              Please check back later.
            </p>
            <button
              type="button"
              onClick={loadQueue}
              className="mt-3 rounded-md border border-amber-400 bg-white px-3 py-1.5 text-sm font-medium text-amber-900 hover:bg-amber-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              Check again
            </button>
          </div>
        )}

        {!unverified && (
          <>
            {/* Stats */}
            <section className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Queue summary">
              <StatCard label="Cases in queue" value={isLoading ? '-' : stats.total} tone="blue" />
              <StatCard label="Waiting for a doctor" value={isLoading ? '-' : stats.unclaimed} tone="amber" />
              <StatCard label="My active cases" value={isLoading ? '-' : stats.mine} tone="green" />
              <StatCard label="Physical visits advised" value={isLoading ? '-' : stats.escalations} tone="gray" />
            </section>

            {/* Filters */}
            <section className="mt-8">
              <div className="flex flex-wrap items-end justify-between gap-3 border-b border-gray-200">
                <div className="flex gap-2" role="group" aria-label="Case filter">
                  {TABS.map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      aria-pressed={tab === t.key}
                      onClick={() => setTab(t.key)}
                      className={`border-b-2 px-4 py-2 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        tab === t.key
                          ? 'border-blue-600 text-blue-700'
                          : 'border-transparent text-gray-700 hover:border-gray-300 hover:text-gray-900'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <div className="pb-2">
                  <label htmlFor="payment-filter" className="mr-2 text-sm font-medium text-gray-800">
                    Payment
                  </label>
                  <select
                    id="payment-filter"
                    value={payment}
                    onChange={(e) => setPayment(e.target.value)}
                    className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    {PAYMENT_FILTERS.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {claimError && (
                <div role="alert" className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-900">
                  {claimError}
                </div>
              )}

              {isLoading && (
                <div className="mt-4">
                  <ListSkeleton rows={4} />
                </div>
              )}

              {!isLoading && error && (
                <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4">
                  <p className="text-sm font-medium text-red-900">{error}</p>
                  <button
                    type="button"
                    onClick={loadQueue}
                    className="mt-3 rounded-md border border-red-300 bg-white px-3 py-1.5 text-sm font-medium text-red-800 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-500"
                  >
                    Try again
                  </button>
                </div>
              )}

              {!isLoading && !error && visible.length === 0 && (
                <div className="mt-4 rounded-lg border border-dashed border-gray-300 bg-white p-10 text-center">
                  <h3 className="text-base font-semibold text-gray-900">No cases here</h3>
                  <p className="mt-1 text-sm text-gray-700">
                    {consultations.length === 0
                      ? 'New consultations in your department will appear here.'
                      : 'No cases match this filter. Try another tab or payment filter.'}
                  </p>
                </div>
              )}

              {!isLoading && !error && visible.length > 0 && (
                <ul className="mt-4 space-y-3">
                  {visible.map((c) => {
                    const unclaimed = !c.doctorId;
                    return (
                      <li key={c.id} className="rounded-lg border border-gray-200 bg-white p-4 transition-shadow hover:shadow-sm">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="truncate text-sm font-semibold text-gray-900">
                                {c.departmentName || 'Consultation'}
                              </h3>
                              <StatusBadge meta={consultationMeta(c.status)} />
                              <StatusBadge meta={paymentMeta(c.paymentStatus)} />
                              {unclaimed && (
                                <span className="inline-flex items-center rounded-full border border-purple-200 bg-purple-50 px-2.5 py-1 text-xs font-semibold text-purple-800">
                                  Unclaimed
                                </span>
                              )}
                            </div>
                            <p className="mt-1 truncate text-sm text-gray-800">
                              Patient: {c.patientName || 'Unknown'} &middot; Ref <span className="font-mono">{c.id}</span>
                            </p>
                            {c.symptoms && <p className="mt-1 line-clamp-2 text-sm text-gray-700">{c.symptoms}</p>}
                            <p className="mt-0.5 text-xs text-gray-600">Updated {formatRelative(c.updatedAt)}</p>
                          </div>

                          <div className="flex flex-shrink-0 flex-wrap gap-2">
                            {unclaimed ? (
                              <>
                                <Link
                                  to={`/consultations/${c.id}`}
                                  className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                >
                                  Preview
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => handleClaim(c.id)}
                                  disabled={claimingId === c.id}
                                  className="rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-60"
                                >
                                  {claimingId === c.id ? 'Taking...' : 'Take case'}
                                </button>
                              </>
                            ) : (
                              <>
                                <Link
                                  to={`/consultations/${c.id}`}
                                  className="rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                                >
                                  Open chat
                                </Link>
                                {isActiveConsultation(c.status) && (
                                  <Link
                                    to={`/doctor/prescriptions?consultation=${c.id}`}
                                    className="rounded-md border border-blue-300 bg-white px-3 py-2 text-sm font-medium text-blue-800 hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                  >
                                    Issue prescription
                                  </Link>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
