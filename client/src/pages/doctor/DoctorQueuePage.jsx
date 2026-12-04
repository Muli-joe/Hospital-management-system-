import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getDoctorQueue } from '../../api/mockData';
import {
  asList,
  consultationMeta,
  formatRelative,
  isActiveConsultation,
  isEscalated,
  paymentMeta,
} from '../../utils/domain';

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
    gray: 'bg-gray-100 text-gray-700',
  };
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</p>
      <p className={`mt-2 inline-flex rounded-lg px-2 py-1 text-2xl font-bold ${tones[tone]}`}>{value}</p>
    </div>
  );
}

function ListSkeleton({ rows = 4 }) {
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

export default function DoctorQueuePage() {
  const { user } = useAuth();

  const [consultations, setConsultations] = useState([]);
  const [notice, setNotice] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'active' | 'closed'

  const loadQueue = useCallback(async () => {
    setIsLoading(true);
    setError('');
    setNotice(null);
    try {
      const { data, notice: fallbackNotice } = await getDoctorQueue();
      setConsultations(asList(data, 'consultations'));
      setNotice(fallbackNotice);
    } catch (err) {
      setError(err?.message || 'Could not load your queue.');
      setConsultations([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const filteredConsultations = useMemo(() => {
    let filtered = [...consultations];

    if (filter === 'active') {
      filtered = filtered.filter((c) => isActiveConsultation(c.status));
    } else if (filter === 'closed') {
      filtered = filtered.filter((c) => c.status === 'CLOSED');
    }

    // Sort by updatedAt descending
    return filtered.sort(
      (a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0)
    );
  }, [consultations, filter]);

  const stats = useMemo(() => {
    const active = consultations.filter((c) => isActiveConsultation(c.status)).length;
    const closed = consultations.filter((c) => c.status === 'CLOSED').length;
    const escalations = consultations.filter((c) => isEscalated(c.status)).length;
    return { total: consultations.length, active, closed, escalations };
  }, [consultations]);

  const firstName = user?.name?.split(' ')[0] || 'Doctor';

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Hello, Dr. {firstName}</h1>
            <p className="mt-1 text-sm text-gray-600">
              Manage your patient consultations and issue prescriptions.
            </p>
          </div>
          <button
            type="button"
            onClick={loadQueue}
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
        <section className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Total cases" value={isLoading ? '—' : stats.total} tone="blue" />
          <StatCard label="Active consultations" value={isLoading ? '—' : stats.active} tone="blue" />
          <StatCard label="Physical visits advised" value={isLoading ? '—' : stats.escalations} tone="amber" />
          <StatCard label="Closed cases" value={isLoading ? '—' : stats.closed} tone="gray" />
        </section>

        {/* Filter tabs */}
        <section className="mt-8">
          <div className="flex gap-2 border-b border-gray-200">
            {[
              { key: 'all', label: 'All' },
              { key: 'active', label: 'Active' },
              { key: 'closed', label: 'Closed' },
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

          {/* Loading */}
          {isLoading && (
            <div className="mt-4">
              <ListSkeleton rows={4} />
            </div>
          )}

          {/* Error */}
          {!isLoading && error && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4">
              <p className="text-sm font-medium text-red-900">{error}</p>
              <button
                type="button"
                onClick={loadQueue}
                className="mt-3 rounded-md border border-red-300 bg-white px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-100"
              >
                Try again
              </button>
            </div>
          )}

          {/* Empty */}
          {!isLoading && !error && filteredConsultations.length === 0 && (
            <div className="mt-4 rounded-lg border border-dashed border-gray-300 bg-white p-10 text-center">
              <h3 className="text-base font-semibold text-gray-900">
                {filter === 'all' ? 'No consultations yet' : `No ${filter} consultations`}
              </h3>
              <p className="mt-1 text-sm text-gray-600">
                {filter === 'all'
                  ? 'Patients will appear here once they start consultations in your department.'
                  : `There are no ${filter} consultations at the moment.`}
              </p>
            </div>
          )}

          {/* List */}
          {!isLoading && !error && filteredConsultations.length > 0 && (
            <ul className="mt-4 space-y-3">
              {filteredConsultations.map((consultation) => (
                <li
                  key={consultation.id}
                  className="rounded-lg border border-gray-200 bg-white p-4 transition-shadow hover:shadow-sm"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-sm font-semibold text-gray-900">
                          {consultation.departmentName || 'Consultation'}
                        </h3>
                        <StatusBadge meta={consultationMeta(consultation.status)} />
                        <StatusBadge meta={paymentMeta(consultation.paymentStatus)} />
                        {consultation.prescriptionId && (
                          <span className="inline-flex items-center rounded-full border border-green-200 bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700">
                            Prescription issued
                          </span>
                        )}
                      </div>
                      <p className="mt-1 truncate text-sm text-gray-600">
                        Patient: {consultation.patientName || 'Unknown'} · Ref{' '}
                        <span className="font-mono">{consultation.id}</span>
                      </p>
                      <p className="mt-0.5 text-xs text-gray-500">
                        Updated {formatRelative(consultation.updatedAt)}
                      </p>
                    </div>

                    <div className="flex flex-shrink-0 flex-wrap gap-2">
                      <Link
                        to={`/consultations/${consultation.id}`}
                        className="rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                      >
                        Open chat
                      </Link>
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