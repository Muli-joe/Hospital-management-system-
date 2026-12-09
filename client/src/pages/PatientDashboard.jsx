import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getMyConsultations, getMyPrescriptions } from '../api/consultations';
import {
  asList,
  consultationMeta,
  formatDateTime,
  formatKES,
  formatRelative,
  isActiveConsultation,
  isEscalated,
  paymentMeta,
} from '../utils/domain';

function StatusBadge({ meta }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${meta.badge}`}>
      {meta.label}
    </span>
  );
}

function StatCard({ label, value, tone = 'blue', to }) {
  const tones = {
    blue: 'bg-blue-50 text-blue-700',
    amber: 'bg-amber-50 text-amber-800',
    green: 'bg-green-50 text-green-700',
    gray: 'bg-gray-100 text-gray-700',
  };
  const content = (
    <div className="rounded-xl border border-gray-200 bg-white p-4 transition-shadow hover:shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</p>
      <p className={`mt-2 inline-flex rounded-lg px-2 py-1 text-2xl font-bold ${tones[tone]}`}>{value}</p>
    </div>
  );
  return to ? <Link to={to}>{content}</Link> : content;
}

function ListSkeleton({ rows = 3 }) {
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

function ErrorPanel({ message, onRetry }) {
  return (
    <div className="rounded-lg border border-red-200 bg-red-50 p-4">
      <p className="text-sm font-medium text-red-900">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-3 rounded-md border border-red-300 bg-white px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-100"
      >
        Try again
      </button>
    </div>
  );
}

export default function PatientDashboard() {
  const { user } = useAuth();

  const [consultations, setConsultations] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [notice, setNotice] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [consultationError, setConsultationError] = useState('');
  const [prescriptionError, setPrescriptionError] = useState('');

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setConsultationError('');
    setPrescriptionError('');
    setNotice(null);

    // Independent failures: a broken prescriptions endpoint must not blank consultations.
    const [consultationResult, prescriptionResult] = await Promise.allSettled([
      getMyConsultations(),
      getMyPrescriptions(),
    ]);

    if (consultationResult.status === 'fulfilled') {
      const { data, notice: n } = consultationResult.value;
      setConsultations(asList(data, 'consultations'));
      if (n) setNotice(n);
    } else {
      setConsultations([]);
      setConsultationError(
        consultationResult.reason?.message || 'Could not load your consultations.'
      );
    }

    if (prescriptionResult.status === 'fulfilled') {
      const { data, notice: n } = prescriptionResult.value;
      setPrescriptions(asList(data, 'prescriptions'));
      if (n) setNotice((prev) => prev || n);
    } else {
      setPrescriptions([]);
      setPrescriptionError(
        prescriptionResult.reason?.message || 'Could not load your prescriptions.'
      );
    }

    setIsLoading(false);
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const sortedConsultations = useMemo(
    () =>
      [...consultations].sort(
        (a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0)
      ),
    [consultations]
  );

  const escalations = useMemo(
    () => sortedConsultations.filter((c) => isEscalated(c.status)),
    [sortedConsultations]
  );

  const unpaid = useMemo(
    () => sortedConsultations.filter((c) => isActiveConsultation(c.status) && (c.paymentStatus === 'PENDING' || c.paymentStatus === 'FAILED')),
    [sortedConsultations]
  );

  const activeCount = sortedConsultations.filter((c) => isActiveConsultation(c.status)).length;
  const firstName = user?.name?.split(' ')[0] || 'there';

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Hello, {firstName}</h1>
            <p className="mt-1 text-sm text-gray-600">
              Track your consultations, payments and verified prescriptions.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
          <Link
            to="/consultations/new"
            className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
          >
            New consultation
          </Link>
            <button
              type="button"
              onClick={loadDashboard}
              disabled={isLoading}
              className="inline-flex items-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-60"
            >
              {isLoading ? 'Refreshing…' : 'Refresh'}
            </button>
          </div>
        </div>

        {/* Demo / fallback notice */}
        {notice && (
          <div className="mt-5 rounded-md border border-purple-200 bg-purple-50 p-3 text-sm text-purple-800">
            {notice}
          </div>
        )}

        {/* Physical visit escalations — highest priority */}
        {!isLoading && escalations.length > 0 && (
          <section className="mt-6" aria-labelledby="escalation-heading">
            <h2 id="escalation-heading" className="sr-only">
              Physical visit recommendations
            </h2>
            <div className="space-y-3">
              {escalations.map((consultation) => (
                <div
                  key={consultation.id}
                  className="rounded-lg border-2 border-amber-300 bg-amber-50 p-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-3">
                      <svg className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                      <div>
                        <h3 className="text-sm font-semibold text-amber-900">
                          Physical hospital visit recommended
                        </h3>
                        <p className="mt-1 text-sm text-amber-800">
                          {consultation.doctorName || 'Your doctor'} ({consultation.departmentName || 'department'})
                          advises an in-person examination for consultation{' '}
                          <span className="font-mono">{consultation.id}</span>. Please visit the hospital
                          with this reference. If symptoms worsen sharply, seek emergency care immediately.
                        </p>
                        <p className="mt-1 text-xs text-amber-700">
                          Updated {formatRelative(consultation.updatedAt)}
                        </p>
                      </div>
                    </div>
                    <Link
                      to={`/consultations/${consultation.id}`}
                      className="inline-flex flex-shrink-0 items-center justify-center rounded-md bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700"
                    >
                      View details
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Stats */}
        <section className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Active consultations" value={isLoading ? '—' : activeCount} tone="blue" />
          <StatCard label="Awaiting payment" value={isLoading ? '—' : unpaid.length} tone="amber" />
          <StatCard label="Physical visits advised" value={isLoading ? '—' : escalations.length} tone="amber" />
          <StatCard label="Prescriptions issued" value={isLoading ? '—' : prescriptions.length} tone="green" />
        </section>

        {/* Payments needing action */}
        {!isLoading && unpaid.length > 0 && (
          <section className="mt-8" aria-labelledby="payments-heading">
            <h2 id="payments-heading" className="text-lg font-semibold text-gray-900">
              Payments needing action
            </h2>
            <p className="text-sm text-gray-600">
              Your doctor begins reviewing once the service fee is confirmed.
            </p>
            <div className="mt-3 space-y-3">
              {unpaid.map((consultation) => (
                <div
                  key={consultation.id}
                  className="flex flex-col gap-3 rounded-lg border border-gray-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-gray-900">
                        {consultation.departmentName || 'Consultation'}
                      </p>
                      <StatusBadge meta={paymentMeta(consultation.paymentStatus)} />
                    </div>
                    <p className="mt-1 text-sm text-gray-600">
                      {formatKES(consultation.serviceFee)} · Ref{' '}
                      <span className="font-mono">{consultation.id}</span>
                    </p>
                  </div>
                  <Link
                    to={`/consultations/${consultation.id}`}
                    className={`inline-flex flex-shrink-0 items-center justify-center rounded-md px-4 py-2 text-sm font-semibold text-white ${
                      consultation.paymentStatus === 'FAILED'
                        ? 'bg-red-600 hover:bg-red-700'
                        : 'bg-blue-600 hover:bg-blue-700'
                    }`}
                  >
                    {consultation.paymentStatus === 'FAILED' ? 'Retry payment' : 'Pay now'}
                  </Link>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Consultations */}
        <section className="mt-8" aria-labelledby="consultations-heading">
          <h2 id="consultations-heading" className="text-lg font-semibold text-gray-900">
            My consultations
          </h2>

          <div className="mt-3">
            {isLoading && <ListSkeleton rows={3} />}

            {!isLoading && consultationError && (
              <ErrorPanel message={consultationError} onRetry={loadDashboard} />
            )}

            {!isLoading && !consultationError && sortedConsultations.length === 0 && (
              <div className="rounded-lg border border-dashed border-gray-300 bg-white p-10 text-center">
                <h3 className="text-base font-semibold text-gray-900">No consultations yet</h3>
                <p className="mt-1 text-sm text-gray-600">
                  Choose a department to describe your symptoms and get matched with a doctor.
                </p>
                <Link
                  to="/"
                  className="mt-4 inline-flex rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  Browse departments
                </Link>
              </div>
            )}

            {!isLoading && !consultationError && sortedConsultations.length > 0 && (
              <ul className="space-y-3">
                {sortedConsultations.map((consultation) => (
                  <li
                    key={consultation.id}
                    className="rounded-lg border border-gray-200 bg-white p-4 transition-shadow hover:shadow-sm"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate text-sm font-semibold text-gray-900">
                            {consultation.departmentName || 'Consultation'}
                          </h3>
                          <StatusBadge meta={consultationMeta(consultation.status)} />
                          <StatusBadge meta={paymentMeta(consultation.paymentStatus)} />
                          {consultation.virtualCallLink && (
                            <span className="inline-flex items-center rounded-full border border-green-200 bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700">
                              Call enabled
                            </span>
                          )}
                        </div>
                        <p className="mt-1 truncate text-sm text-gray-600">
                          {consultation.doctorName || 'Awaiting doctor assignment'} ·{' '}
                          {formatKES(consultation.serviceFee)}
                        </p>
                        <p className="mt-0.5 text-xs text-gray-500">
                          Ref <span className="font-mono">{consultation.id}</span> · Started{' '}
                          {formatDateTime(consultation.createdAt)} · Updated{' '}
                          {formatRelative(consultation.updatedAt)}
                        </p>
                      </div>

                      <div className="flex flex-shrink-0 flex-wrap gap-2">
                        {consultation.prescriptionId && (
                          <Link
                            to={`/prescriptions/${consultation.prescriptionId}`}
                            className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                          >
                            Prescription
                          </Link>
                        )}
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
          </div>
        </section>

        {/* Prescriptions */}
        <section className="mt-8" aria-labelledby="prescriptions-heading">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 id="prescriptions-heading" className="text-lg font-semibold text-gray-900">
              Verified prescriptions
            </h2>
            <Link to="/prescriptions/verify" className="text-sm font-medium text-blue-600 hover:text-blue-700">
              Verify a code
            </Link>
          </div>

          <div className="mt-3">
            {isLoading && <ListSkeleton rows={2} />}

            {!isLoading && prescriptionError && (
              <ErrorPanel message={prescriptionError} onRetry={loadDashboard} />
            )}

            {!isLoading && !prescriptionError && prescriptions.length === 0 && (
              <div className="rounded-lg border border-dashed border-gray-300 bg-white p-10 text-center">
                <h3 className="text-base font-semibold text-gray-900">No prescriptions issued yet</h3>
                <p className="mt-1 text-sm text-gray-600">
                  Once a doctor issues a prescription, it appears here as a printable, verifiable statement.
                </p>
              </div>
            )}

            {!isLoading && !prescriptionError && prescriptions.length > 0 && (
              <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                {prescriptions.map((prescription) => (
                  <li
                    key={prescription.id}
                    className="rounded-lg border border-gray-200 bg-white p-4 transition-shadow hover:shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                          Verification code
                        </p>
                        <p className="font-mono text-sm font-bold text-blue-700">
                          {prescription.verificationCode}
                        </p>
                        <p className="mt-2 truncate text-sm text-gray-900">
                          {prescription.doctorName} · {prescription.department}
                        </p>
                        <p className="text-xs text-gray-500">
                          Issued {formatDateTime(prescription.issuedDate)} ·{' '}
                          {prescription.medications?.length || 0} medication
                          {prescription.medications?.length === 1 ? '' : 's'}
                        </p>
                      </div>
                      <Link
                        to={`/prescriptions/${prescription.id}`}
                        className="flex-shrink-0 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                      >
                        View statement
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}