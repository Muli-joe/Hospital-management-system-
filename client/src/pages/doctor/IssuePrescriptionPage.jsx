import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { formatDateTime, isActiveConsultation, paymentMeta } from '../../utils/domain';
import { getConsultation, getDoctorQueue, getMyPrescriptions, issuePrescription } from '../../api/consultations';

const LIMITS = { medication: 200, dosage: 100, instructions: 1000 };
const EMPTY = { medication: '', dosage: '', instructions: '' };

function validate(values) {
  const errors = {};
  const medication = values.medication.trim();
  const dosage = values.dosage.trim();
  if (!medication) errors.medication = 'Enter the medication name.';
  else if (medication.length > LIMITS.medication) errors.medication = `Keep this under ${LIMITS.medication} characters.`;
  if (!dosage) errors.dosage = 'Enter the dosage, for example "500mg, 3 times a day".';
  else if (dosage.length > LIMITS.dosage) errors.dosage = `Keep this under ${LIMITS.dosage} characters.`;
  if (values.instructions.length > LIMITS.instructions) {
    errors.instructions = `Keep this under ${LIMITS.instructions} characters.`;
  }
  return errors;
}

function MessagePanel({ title, text, to, linkLabel }) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-gray-50 p-6">
      <div role="alert" className="w-full max-w-md rounded-lg bg-white p-8 text-center shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
        {text && <p className="mt-2 text-sm text-gray-700">{text}</p>}
        {to && (
          <Link
            to={to}
            className="mt-6 inline-block rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            {linkLabel}
          </Link>
        )}
      </div>
    </div>
  );
}

function ConfirmDialog({ values, isSubmitting, onCancel, onConfirm }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !isSubmitting && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isSubmitting, onCancel]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="confirm-title" className="w-full max-w-lg rounded-lg bg-white p-6 shadow-xl">
        <h2 id="confirm-title" className="text-lg font-semibold text-gray-900">
          Confirm prescription
        </h2>
        <p className="mt-2 text-sm text-gray-700">
          This is <strong>irreversible</strong>. Once issued, a prescription cannot be edited or deleted.
        </p>
        <dl className="mt-4 space-y-2 rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm">
          <div>
            <dt className="text-xs font-medium uppercase text-gray-600">Medication</dt>
            <dd className="text-gray-900">{values.medication.trim()}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase text-gray-600">Dosage</dt>
            <dd className="text-gray-900">{values.dosage.trim()}</dd>
          </div>
          {values.instructions.trim() && (
            <div>
              <dt className="text-xs font-medium uppercase text-gray-600">Instructions</dt>
              <dd className="whitespace-pre-wrap text-gray-900">{values.instructions.trim()}</dd>
            </div>
          )}
        </dl>
        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            autoFocus
            className="flex-1 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
          >
            Go back and edit
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className="flex-1 rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50"
          >
            {isSubmitting ? 'Issuing...' : 'Confirm and issue'}
          </button>
        </div>
      </div>
    </div>
  );
}

// Shown when no consultation is chosen: lists the doctor's own active cases.
function CasePicker() {
  const { user } = useAuth();
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    getDoctorQueue()
      .then(({ data }) => {
        if (!cancelled) setCases(data.filter((c) => c.doctorId === user?.id && isActiveConsultation(c.status)));
      })
      .catch((err) => !cancelled && setError(err?.message || 'Could not load your cases.'))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <h1 className="text-xl font-bold text-gray-900">Issue a prescription</h1>
        <p className="mt-1 text-sm text-gray-700">Choose the consultation this prescription is for.</p>

        {loading && <p role="status" className="mt-6 text-sm text-gray-700">Loading your cases...</p>}
        {error && <p role="alert" className="mt-6 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-900">{error}</p>}

        {!loading && !error && cases.length === 0 && (
          <div className="mt-6 rounded-lg border border-dashed border-gray-300 bg-white p-10 text-center">
            <p className="text-sm text-gray-700">You have no active cases yet. Take a case from the queue first.</p>
            <Link to="/doctor/queue" className="mt-4 inline-block rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
              Go to the queue
            </Link>
          </div>
        )}

        {!loading && cases.length > 0 && (
          <ul className="mt-6 space-y-3">
            {cases.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white p-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900">
                    {c.patientName || 'Patient'} &middot; {c.departmentName}
                  </p>
                  <p className="text-xs text-gray-700">
                    Ref <span className="font-mono">{c.id}</span> &middot; {paymentMeta(c.paymentStatus).label}
                  </p>
                </div>
                <Link
                  to={`/doctor/prescriptions?consultation=${c.id}`}
                  className="rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                >
                  Select
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function IssueForm({ consultationId, user }) {
  const [consultation, setConsultation] = useState(null);
  const [existing, setExisting] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [issued, setIssued] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setLoadError('');
      try {
        const { data } = await getConsultation(consultationId);
        const mine = await getMyPrescriptions()
          .then((r) => r.data.filter((p) => String(p.consultationId) === String(consultationId)))
          .catch(() => []);
        if (!cancelled) {
          setConsultation(data.consultation);
          setExisting(mine);
        }
      } catch (err) {
        if (!cancelled) setLoadError(err?.message || 'Could not load this consultation.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [consultationId]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-gray-50" role="status">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          <p className="mt-4 text-sm text-gray-700">Loading consultation...</p>
        </div>
      </div>
    );
  }

  if (loadError) return <MessagePanel title={loadError} to="/doctor/queue" linkLabel="Back to queue" />;

  if (user?.role !== 'DOCTOR') {
    return <MessagePanel title="Only doctors can issue prescriptions." to="/" linkLabel="Go home" />;
  }

  if (consultation.doctorId !== user.id) {
    return (
      <MessagePanel
        title="This case is not assigned to you"
        text={
          consultation.doctorId
            ? 'Only the assigned doctor can issue a prescription for this consultation.'
            : 'Take this case from the queue first.'
        }
        to="/doctor/queue"
        linkLabel="Back to queue"
      />
    );
  }

  if (consultation.status === 'CANCELLED' || consultation.status === 'CLOSED') {
    return (
      <MessagePanel
        title="This consultation is cancelled"
        text="You cannot issue a prescription for a cancelled consultation."
        to="/doctor/queue"
        linkLabel="Back to queue"
      />
    );
  }

  if (consultation.paymentStatus !== 'PAID') {
    return (
      <MessagePanel
        title="Payment not completed"
        text="You can issue a prescription once the patient has paid the service fee."
        to={`/consultations/${consultation.id}`}
        linkLabel="Back to consultation"
      />
    );
  }

  const setField = (field) => (e) => {
    setValues((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitError('');
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length === 0) setConfirmOpen(true);
  };

  const handleConfirm = async () => {
    setSubmitting(true);
    setSubmitError('');
    try {
      const { data } = await issuePrescription({
        consultationId: consultation.id,
        medication: values.medication.trim(),
        dosage: values.dosage.trim(),
        instructions: values.instructions.trim(),
      });
      setIssued(data.prescription);
      setExisting((prev) => [
        ...prev,
        { id: data.prescription.id, verificationCode: data.prescription.verificationCode, consultationId: consultation.id },
      ]);
    } catch (err) {
      setSubmitError(err?.message || 'Could not issue the prescription.');
    } finally {
      setSubmitting(false);
      setConfirmOpen(false);
    }
  };

  const inputClass = (field) =>
    `mt-1 block w-full rounded-md border px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-1 ${
      errors[field] ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500'
    }`;

  const errorText = (field) =>
    errors[field] ? (
      <p id={`${field}-error`} role="alert" className="mt-1 text-sm text-red-700">
        {errors[field]}
      </p>
    ) : null;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="mb-4">
          <Link to={`/consultations/${consultation.id}`} className="text-sm font-medium text-blue-700 hover:text-blue-800">
            &larr; Back to consultation
          </Link>
        </div>

        <div className="mb-6 rounded-lg border border-gray-200 bg-white p-4">
          <h1 className="text-xl font-bold text-gray-900">Issue prescription</h1>
          <p className="mt-1 text-sm text-gray-800">
            Patient: <strong>{consultation.patientName || 'Unknown'}</strong> &middot; Department:{' '}
            <strong>{consultation.departmentName}</strong>
          </p>
          <p className="mt-1 text-xs text-gray-600">Consultation started {formatDateTime(consultation.createdAt)}</p>
        </div>

        {/* Already issued for this consultation */}
        {existing.length > 0 && (
          <div role="status" className="mb-6 rounded-lg border border-green-300 bg-green-50 p-4 text-sm text-green-900">
            <p className="font-semibold">
              {existing.length} prescription{existing.length === 1 ? '' : 's'} already issued for this consultation
            </p>
            <ul className="mt-1 space-y-0.5">
              {existing.map((p) => (
                <li key={p.id}>
                  <Link to={`/prescriptions/${p.id}`} className="font-mono underline">
                    {p.verificationCode}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Success */}
        {issued ? (
          <div role="status" className="rounded-lg border-2 border-green-300 bg-green-50 p-6 text-center">
            <h2 className="text-lg font-semibold text-green-900">Prescription issued</h2>
            <p className="mt-2 text-sm text-green-900">Verification code</p>
            <p className="mt-1 font-mono text-2xl font-bold text-green-900">{issued.verificationCode}</p>
            <p className="mt-2 text-sm text-green-900">The patient can see it on their dashboard and verify it on the public verification page.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link
                to={`/prescriptions/${issued.id}`}
                className="rounded-md bg-green-700 px-4 py-2 text-sm font-semibold text-white hover:bg-green-800 focus:outline-none focus:ring-2 focus:ring-green-600 focus:ring-offset-2"
              >
                View statement
              </Link>
              <button
                type="button"
                onClick={() => {
                  setIssued(null);
                  setValues(EMPTY);
                }}
                className="rounded-md border border-green-700 bg-white px-4 py-2 text-sm font-semibold text-green-900 hover:bg-green-100 focus:outline-none focus:ring-2 focus:ring-green-600"
              >
                Issue another medication
              </button>
              <Link
                to="/doctor/queue"
                className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50"
              >
                Back to queue
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-6 rounded-lg border-2 border-amber-300 bg-amber-50 p-4">
              <h3 className="text-sm font-semibold text-amber-900">Irreversible action</h3>
              <p className="mt-1 text-sm text-amber-900">
                Once issued, a prescription cannot be edited or deleted. Each prescription covers one medication and gets its own verification code.
              </p>
            </div>

            {submitError && (
              <div role="alert" className="mb-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-900">
                {submitError}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-5 rounded-lg border border-gray-200 bg-white p-5">
              <div>
                <label htmlFor="medication" className="block text-sm font-medium text-gray-800">
                  Medication name
                </label>
                <input
                  id="medication"
                  type="text"
                  value={values.medication}
                  onChange={setField('medication')}
                  placeholder="e.g. Amoxicillin 500mg"
                  aria-invalid={errors.medication ? 'true' : 'false'}
                  aria-describedby={errors.medication ? 'medication-error' : undefined}
                  className={inputClass('medication')}
                />
                {errorText('medication')}
              </div>

              <div>
                <label htmlFor="dosage" className="block text-sm font-medium text-gray-800">
                  Dosage
                </label>
                <input
                  id="dosage"
                  type="text"
                  value={values.dosage}
                  onChange={setField('dosage')}
                  placeholder="e.g. 1 capsule, 3 times a day for 5 days"
                  aria-invalid={errors.dosage ? 'true' : 'false'}
                  aria-describedby={errors.dosage ? 'dosage-error' : undefined}
                  className={inputClass('dosage')}
                />
                {errorText('dosage')}
              </div>

              <div>
                <label htmlFor="instructions" className="block text-sm font-medium text-gray-800">
                  Instructions (optional)
                </label>
                <textarea
                  id="instructions"
                  rows={3}
                  value={values.instructions}
                  onChange={setField('instructions')}
                  placeholder="e.g. Take after meals. Return for review in 7 days."
                  aria-invalid={errors.instructions ? 'true' : 'false'}
                  aria-describedby={errors.instructions ? 'instructions-error' : undefined}
                  className={inputClass('instructions')}
                />
                <p className="mt-1 text-xs text-gray-600">{values.instructions.length}/{LIMITS.instructions}</p>
                {errorText('instructions')}
              </div>

              <div className="flex gap-3">
                <Link
                  to={`/consultations/${consultation.id}`}
                  className="flex-1 rounded-md border border-gray-300 bg-white px-4 py-2 text-center text-sm font-medium text-gray-800 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  className="flex-1 rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                >
                  Review and issue
                </button>
              </div>
            </form>
          </>
        )}

        {confirmOpen && (
          <ConfirmDialog
            values={values}
            isSubmitting={submitting}
            onCancel={() => setConfirmOpen(false)}
            onConfirm={handleConfirm}
          />
        )}
      </div>
    </div>
  );
}

export default function IssuePrescriptionPage() {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const consultationId = searchParams.get('consultation');

  if (!consultationId) return <CasePicker />;
  return <IssueForm key={consultationId} consultationId={consultationId} user={user} />;
}
