import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getAdminDoctors, updateDoctorStatus } from '../../api/mockData';
import { asList, formatDate } from '../../utils/domain';

function StatusBadge({ status }) {
  const config = {
    ACTIVE: { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200', label: 'Active' },
    INACTIVE: { bg: 'bg-gray-100', text: 'text-gray-600', border: 'border-gray-200', label: 'Inactive' },
  };
  const { bg, text, border, label } = config[status] || config.INACTIVE;
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${bg} ${text} ${border}`}>
      {label}
    </span>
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

export default function AdminDoctorsPage() {
  const { user } = useAuth();

  const [doctors, setDoctors] = useState([]);
  const [notice, setNotice] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const loadDoctors = useCallback(async () => {
    setIsLoading(true);
    setError('');
    setNotice(null);
    try {
      const { data, notice: fallbackNotice } = await getAdminDoctors();
      setDoctors(asList(data, 'doctors'));
      setNotice(fallbackNotice);
    } catch (err) {
      setError(err?.message || 'Could not load doctors.');
      setDoctors([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDoctors();
  }, [loadDoctors]);

  const handleToggleStatus = async (doctor) => {
    const newStatus = doctor.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    setUpdatingId(doctor.id);
    try {
      await updateDoctorStatus(doctor.id, newStatus);
      setDoctors((prev) =>
        prev.map((d) => (d.id === doctor.id ? { ...d, status: newStatus } : d))
      );
    } catch (err) {
      setError(err?.message || 'Could not update doctor status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const stats = useMemo(() => {
    const active = doctors.filter((d) => d.status === 'ACTIVE').length;
    const inactive = doctors.filter((d) => d.status === 'INACTIVE').length;
    return { total: doctors.length, active, inactive };
  }, [doctors]);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Manage doctors</h1>
            <p className="mt-1 text-sm text-gray-600">
              View and manage all registered doctors in the system.
            </p>
          </div>
          <button
            type="button"
            onClick={loadDoctors}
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
        <section className="mt-6 grid grid-cols-3 gap-3">
          <div className="rounded-lg border border-gray-200 bg-white p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Total doctors</p>
            <p className="mt-2 inline-flex rounded-lg bg-blue-50 px-2 py-1 text-2xl font-bold text-blue-700">
              {isLoading ? '—' : stats.total}
            </p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-white p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Active</p>
            <p className="mt-2 inline-flex rounded-lg bg-green-50 px-2 py-1 text-2xl font-bold text-green-700">
              {isLoading ? '—' : stats.active}
            </p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-white p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Inactive</p>
            <p className="mt-2 inline-flex rounded-lg bg-gray-100 px-2 py-1 text-2xl font-bold text-gray-700">
              {isLoading ? '—' : stats.inactive}
            </p>
          </div>
        </section>

        {/* Error */}
        {error && (
          <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-medium text-red-900">{error}</p>
            <button
              type="button"
              onClick={loadDoctors}
              className="mt-3 rounded-md border border-red-300 bg-white px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-100"
            >
              Try again
            </button>
          </div>
        )}

        {/* Loading */}
        {isLoading && (
          <div className="mt-6">
            <ListSkeleton rows={5} />
          </div>
        )}

        {/* Empty */}
        {!isLoading && !error && doctors.length === 0 && (
          <div className="mt-6 rounded-lg border border-dashed border-gray-300 bg-white p-10 text-center">
            <h3 className="text-base font-semibold text-gray-900">No doctors registered</h3>
            <p className="mt-1 text-sm text-gray-600">
              Doctors will appear here once they register on the platform.
            </p>
          </div>
        )}

        {/* List */}
        {!isLoading && !error && doctors.length > 0 && (
          <ul className="mt-6 space-y-3">
            {doctors.map((doctor) => (
              <li
                key={doctor.id}
                className="rounded-lg border border-gray-200 bg-white p-4 transition-shadow hover:shadow-sm"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-sm font-semibold text-gray-900">{doctor.name}</h3>
                      <StatusBadge status={doctor.status} />
                    </div>
                    <p className="mt-1 truncate text-sm text-gray-600">
                      {doctor.specialization} · {doctor.department}
                    </p>
                    <p className="mt-0.5 text-xs text-gray-500">
                      {doctor.email} · Joined {formatDate(doctor.joinedAt)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleStatus(doctor)}
                    disabled={updatingId === doctor.id}
                    className={`flex-shrink-0 rounded-md px-3 py-2 text-sm font-medium transition-colors disabled:opacity-50 ${
                      doctor.status === 'ACTIVE'
                        ? 'border border-red-300 bg-white text-red-700 hover:bg-red-50'
                        : 'border border-green-300 bg-white text-green-700 hover:bg-green-50'
                    }`}
                  >
                    {updatingId === doctor.id
                      ? 'Updating…'
                      : doctor.status === 'ACTIVE'
                      ? 'Deactivate'
                      : 'Activate'}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}