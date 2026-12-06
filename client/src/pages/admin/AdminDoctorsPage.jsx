import { useCallback, useEffect, useMemo, useState } from 'react';
import { getAdminDepartments, getAdminDoctors, setDoctorDepartment, setDoctorVerified } from '../../api/admin';
import { formatDate } from '../../utils/domain';

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending approval' },
  { key: 'verified', label: 'Verified' },
];

function VerifiedBadge({ verified }) {
  return verified ? (
    <span className="inline-flex items-center rounded-full border border-green-200 bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-800">
      Verified
    </span>
  ) : (
    <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900">
      Pending approval
    </span>
  );
}

function ListSkeleton({ rows = 4 }) {
  return (
    <div className="space-y-3" role="status" aria-label="Loading doctors">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="animate-pulse rounded-lg border border-gray-200 bg-white p-4">
          <div className="h-12 rounded bg-gray-100" />
        </div>
      ))}
    </div>
  );
}

export default function AdminDoctorsPage() {
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [departmentsError, setDepartmentsError] = useState('');
  const [actionError, setActionError] = useState('');
  const [tab, setTab] = useState('all');
  const [busyId, setBusyId] = useState(null);
  const [confirmRevokeId, setConfirmRevokeId] = useState(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError('');
    setDepartmentsError('');
    setActionError('');
    // Independent failures: a broken departments list must not hide the doctors.
    const [doctorsResult, departmentsResult] = await Promise.allSettled([getAdminDoctors(), getAdminDepartments()]);

    if (doctorsResult.status === 'fulfilled') {
      setDoctors(doctorsResult.value.data);
    } else {
      setDoctors([]);
      setError(doctorsResult.reason?.message || 'Could not load doctors.');
    }
    if (departmentsResult.status === 'fulfilled') {
      setDepartments(departmentsResult.value.data);
    } else {
      setDepartments([]);
      setDepartmentsError(departmentsResult.reason?.message || 'Could not load departments.');
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const replace = (updated) => setDoctors((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));

  const run = async (doctor, action) => {
    setBusyId(doctor.id);
    setActionError('');
    try {
      const { data } = await action();
      replace(data);
    } catch (err) {
      setActionError(`${doctor.name}: ${err?.message || 'Could not save the change.'}`);
    } finally {
      setBusyId(null);
      setConfirmRevokeId(null);
    }
  };

  const handleDepartment = (doctor, value) =>
    run(doctor, () => setDoctorDepartment(doctor.id, value === '' ? null : Number(value)));

  const handleVerify = (doctor, verified) => run(doctor, () => setDoctorVerified(doctor.id, verified));

  const stats = useMemo(
    () => ({
      total: doctors.length,
      pending: doctors.filter((d) => !d.verified).length,
      verified: doctors.filter((d) => d.verified).length,
    }),
    [doctors],
  );

  const visible = useMemo(() => {
    if (tab === 'pending') return doctors.filter((d) => !d.verified);
    if (tab === 'verified') return doctors.filter((d) => d.verified);
    return doctors;
  }, [doctors, tab]);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Manage doctors</h1>
            <p className="mt-1 text-sm text-gray-700">
              Approve doctor accounts and assign each doctor to a department. Doctors only see cases once they are
              approved and have a department.
            </p>
          </div>
          <button
            type="button"
            onClick={load}
            disabled={isLoading}
            className="inline-flex items-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-800 transition-colors hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
          >
            {isLoading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>

        <section className="mt-6 grid grid-cols-3 gap-3" aria-label="Doctor summary">
          <div className="rounded-lg border border-gray-200 bg-white p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-600">Total doctors</p>
            <p className="mt-2 inline-flex rounded-lg bg-blue-50 px-2 py-1 text-2xl font-bold text-blue-800">
              {isLoading ? '-' : stats.total}
            </p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-white p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-600">Pending approval</p>
            <p className="mt-2 inline-flex rounded-lg bg-amber-50 px-2 py-1 text-2xl font-bold text-amber-900">
              {isLoading ? '-' : stats.pending}
            </p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-white p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-600">Verified</p>
            <p className="mt-2 inline-flex rounded-lg bg-green-50 px-2 py-1 text-2xl font-bold text-green-800">
              {isLoading ? '-' : stats.verified}
            </p>
          </div>
        </section>

        {departmentsError && (
          <div role="alert" className="mt-5 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            Departments could not be loaded, so you can't assign them right now. {departmentsError}
          </div>
        )}

        {actionError && (
          <div role="alert" className="mt-5 flex items-start justify-between gap-3 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-900">
            <span>{actionError}</span>
            <button type="button" onClick={() => setActionError('')} className="font-medium underline">
              Dismiss
            </button>
          </div>
        )}

        <section className="mt-8">
          <div className="flex gap-2 border-b border-gray-200" role="group" aria-label="Doctor filter">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                aria-pressed={tab === t.key}
                onClick={() => setTab(t.key)}
                className={`border-b-2 px-4 py-2 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  tab === t.key ? 'border-blue-600 text-blue-700' : 'border-transparent text-gray-700 hover:border-gray-300 hover:text-gray-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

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
                onClick={load}
                className="mt-3 rounded-md border border-red-300 bg-white px-3 py-1.5 text-sm font-medium text-red-800 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                Try again
              </button>
            </div>
          )}

          {!isLoading && !error && visible.length === 0 && (
            <div className="mt-4 rounded-lg border border-dashed border-gray-300 bg-white p-10 text-center">
              <h3 className="text-base font-semibold text-gray-900">
                {doctors.length === 0 ? 'No doctor accounts yet' : 'No doctors in this view'}
              </h3>
              <p className="mt-1 text-sm text-gray-700">
                {doctors.length === 0
                  ? 'Doctor accounts appear here once they are created.'
                  : 'Try another tab.'}
              </p>
            </div>
          )}

          {!isLoading && !error && visible.length > 0 && (
            <ul className="mt-4 space-y-3">
              {visible.map((doctor) => {
                const busy = busyId === doctor.id;
                const needsDepartment = !doctor.verified && !doctor.departmentId;
                return (
                  <li key={doctor.id} className="rounded-lg border border-gray-200 bg-white p-4 transition-shadow hover:shadow-sm">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate text-sm font-semibold text-gray-900">{doctor.name}</h3>
                          <VerifiedBadge verified={doctor.verified} />
                        </div>
                        <p className="mt-1 truncate text-sm text-gray-800">
                          {doctor.specialization || 'No specialty set'} &middot; {doctor.email}
                        </p>
                        <p className="mt-0.5 text-xs text-gray-600">Joined {formatDate(doctor.joinedAt)}</p>
                        {doctor.verified && !doctor.departmentId && (
                          <p className="mt-1 text-xs font-medium text-amber-900">
                            Verified but no department: this doctor will not see any cases.
                          </p>
                        )}
                      </div>

                      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                        <div>
                          <label htmlFor={`dept-${doctor.id}`} className="block text-xs font-medium text-gray-800">
                            Department
                          </label>
                          <select
                            id={`dept-${doctor.id}`}
                            value={doctor.departmentId ?? ''}
                            onChange={(e) => handleDepartment(doctor, e.target.value)}
                            disabled={busy || departments.length === 0}
                            className="mt-1 block w-full min-w-[12rem] rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-60"
                          >
                            <option value="">No department</option>
                            {departments.map((d) => (
                              <option key={d.id} value={d.id}>
                                {d.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        {doctor.verified ? (
                          confirmRevokeId === doctor.id ? (
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => handleVerify(doctor, false)}
                                disabled={busy}
                                className="rounded-md bg-red-700 px-3 py-2 text-sm font-semibold text-white hover:bg-red-800 focus:outline-none focus:ring-2 focus:ring-red-600 focus:ring-offset-2 disabled:opacity-60"
                              >
                                {busy ? 'Saving...' : 'Confirm revoke'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmRevokeId(null)}
                                disabled={busy}
                                className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmRevokeId(doctor.id)}
                              disabled={busy}
                              className="rounded-md border border-red-300 bg-white px-3 py-2 text-sm font-medium text-red-800 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-60"
                            >
                              Revoke approval
                            </button>
                          )
                        ) : (
                          <div>
                            <button
                              type="button"
                              onClick={() => handleVerify(doctor, true)}
                              disabled={busy || needsDepartment}
                              aria-describedby={needsDepartment ? `hint-${doctor.id}` : undefined}
                              className="rounded-md bg-green-700 px-3 py-2 text-sm font-semibold text-white hover:bg-green-800 focus:outline-none focus:ring-2 focus:ring-green-600 focus:ring-offset-2 disabled:opacity-50"
                            >
                              {busy ? 'Saving...' : 'Approve'}
                            </button>
                            {needsDepartment && (
                              <p id={`hint-${doctor.id}`} className="mt-1 text-xs text-gray-700">
                                Choose a department first.
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
