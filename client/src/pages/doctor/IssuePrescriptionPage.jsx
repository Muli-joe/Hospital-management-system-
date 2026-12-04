import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { formatDateTime } from '../../utils/domain';
import { getConsultation, issuePrescription } from '../../api/mockData';

function MedicationRow({ medication, index, onChange, onRemove, canRemove }) {
  return (
    <div className="grid grid-cols-1 gap-3 rounded-lg border border-gray-200 bg-white p-4 sm:grid-cols-12">
      <div className="sm:col-span-4">
        <label className="block text-xs font-medium text-gray-700">Medication name</label>
        <input
          type="text"
          value={medication.name}
          onChange={(e) => onChange(index, 'name', e.target.value)}
          placeholder="e.g. Amoxicillin 500mg"
          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          required
        />
      </div>
      <div className="sm:col-span-3">
        <label className="block text-xs font-medium text-gray-700">Dosage</label>
        <input
          type="text"
          value={medication.dosage}
          onChange={(e) => onChange(index, 'dosage', e.target.value)}
          placeholder="e.g. 1 capsule 3x daily"
          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          required
        />
      </div>
      <div className="sm:col-span-4">
        <label className="block text-xs font-medium text-gray-700">Instructions</label>
        <input
          type="text"
          value={medication.instructions}
          onChange={(e) => onChange(index, 'instructions', e.target.value)}
          placeholder="e.g. Take after meals"
          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      </div>
      <div className="flex items-end sm:col-span-1">
        {canRemove && (
          <button
            type="button"
            onClick={() => onRemove(index)}
            className="rounded-md border border-red-300 bg-white px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
            aria-label="Remove medication"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}

function ConfirmDialog({ isOpen, onCancel, onConfirm, isSubmitting, medications }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-lg bg-white p-6 shadow-xl">
        <h2 className="text-lg font-semibold text-gray-900">Confirm prescription issuance</h2>
        <p className="mt-2 text-sm text-gray-600">
          This action is <strong>irreversible</strong>. Once issued, the prescription cannot be edited or deleted.
          Please review the details below.
        </p>

        <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
          <h3 className="text-sm font-semibold text-gray-900">Medications ({medications.length})</h3>
          <ul className="mt-2 space-y-2">
            {medications.map((med, index) => (
              <li key={index} className="text-sm text-gray-700">
                <strong>{med.name}</strong> — {med.dosage}
                {med.instructions && <span className="text-gray-500"> · {med.instructions}</span>}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="flex-1 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className="flex-1 rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {isSubmitting ? 'Issuing…' : 'Confirm & Issue'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function IssuePrescriptionPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { hasRole } = useAuth();

  const consultationId = searchParams.get('consultation');

  const [consultation, setConsultation] = useState(null);
  const [existingPrescription, setExistingPrescription] = useState(null);
  const [medications, setMedications] = useState([{ name: '', dosage: '', instructions: '' }]);
  const [notes, setNotes] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [error, setError] = useState('');

  // Load consultation
  useEffect(() => {
    if (!consultationId) {
      setError('No consultation specified.');
      setIsLoading(false);
      return;
    }

    const loadConsultation = async () => {
      setIsLoading(true);
      setError('');
      try {
        const { data } = await getConsultation(consultationId);
        if (!data.consultation) {
          setError('Consultation not found.');
          return;
        }
        setConsultation(data.consultation);

        // Check if prescription already exists
        if (data.consultation.prescriptionId) {
          // Fetch the existing prescription
          const { data: prescriptionData } = await import('../../api/mockData').then((m) =>
            m.getPrescription(data.consultation.prescriptionId)
          );
          setExistingPrescription(prescriptionData.prescription);
        }
      } catch (err) {
        setError(err?.message || 'Could not load consultation.');
      } finally {
        setIsLoading(false);
      }
    };

    loadConsultation();
  }, [consultationId]);

  // Role check
  useEffect(() => {
    if (!isLoading && !hasRole('DOCTOR')) {
      setError('Only doctors can issue prescriptions.');
    }
  }, [isLoading, hasRole]);

  const handleMedicationChange = (index, field, value) => {
    setMedications((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleRemoveMedication = (index) => {
    setMedications((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddMedication = () => {
    setMedications((prev) => [...prev, { name: '', dosage: '', instructions: '' }]);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setShowConfirmDialog(true);
  };

  const handleConfirmIssue = useCallback(async () => {
    if (!consultation) return;

    setIsSubmitting(true);
    setError('');
    try {
      const { data } = await issuePrescription(consultation.id, {
        medications,
        notes,
      });
      navigate(`/prescriptions/${data.prescription.id}`, { replace: true });
    } catch (err) {
      setError(err?.message || 'Could not issue prescription.');
      setShowConfirmDialog(false);
    } finally {
      setIsSubmitting(false);
    }
  }, [consultation, medications, notes, navigate]);

  // Loading state
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
          <p className="mt-4 text-sm text-gray-600">Loading consultation…</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
        <div className="w-full max-w-md rounded-lg bg-white p-8 text-center shadow-sm">
          <svg className="mx-auto h-12 w-12 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <h2 className="mt-4 text-lg font-semibold text-gray-900">{error}</h2>
          <Link
            to="/doctor/queue"
            className="mt-6 inline-block rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Back to queue
          </Link>
        </div>
      </div>
    );
  }

  // Existing prescription
  if (existingPrescription) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-lg border-2 border-green-300 bg-green-50 p-6 text-center">
            <svg className="mx-auto h-12 w-12 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <h2 className="mt-4 text-lg font-semibold text-green-900">Prescription already issued</h2>
            <p className="mt-2 text-sm text-green-800">
              A prescription has already been issued for this consultation. You can view it below.
            </p>
            <Link
              to={`/prescriptions/${existingPrescription.id}`}
              className="mt-4 inline-block rounded-md bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700"
            >
              View prescription
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Consultation not ready for prescription
  if (consultation.paymentStatus !== 'PAID') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
        <div className="w-full max-w-md rounded-lg bg-white p-8 text-center shadow-sm">
          <svg className="mx-auto h-12 w-12 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <h2 className="mt-4 text-lg font-semibold text-gray-900">Payment not completed</h2>
          <p className="mt-2 text-sm text-gray-600">
            You cannot issue a prescription until the patient has paid the service fee.
          </p>
          <Link
            to={`/consultations/${consultation.id}`}
            className="mt-6 inline-block rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Back to consultation
          </Link>
        </div>
      </div>
    );
  }

  if (consultation.status === 'CLOSED') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
        <div className="w-full max-w-md rounded-lg bg-white p-8 text-center shadow-sm">
          <svg className="mx-auto h-12 w-12 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <h2 className="mt-4 text-lg font-semibold text-gray-900">Consultation closed</h2>
          <p className="mt-2 text-sm text-gray-600">
            You cannot issue a prescription for a closed consultation.
          </p>
          <Link
            to="/doctor/queue"
            className="mt-6 inline-block rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Back to queue
          </Link>
        </div>
      </div>
    );
  }

  // Form
  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        {/* Back link */}
        <div className="mb-4">
          <Link to={`/consultations/${consultation.id}`} className="text-sm font-medium text-blue-600 hover:text-blue-700">
            ← Back to consultation
          </Link>
        </div>

        {/* Header */}
        <div className="mb-6 rounded-lg border border-gray-200 bg-white p-4">
          <h1 className="text-xl font-bold text-gray-900">Issue prescription</h1>
          <p className="mt-1 text-sm text-gray-600">
            Patient: <strong>{consultation.patientName || 'Unknown'}</strong> · Department:{' '}
            <strong>{consultation.departmentName}</strong>
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Consultation started {formatDateTime(consultation.createdAt)}
          </p>
        </div>

        {/* Warning */}
        <div className="mb-6 rounded-lg border-2 border-amber-300 bg-amber-50 p-4">
          <div className="flex items-start gap-3">
            <svg className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <div>
              <h3 className="text-sm font-semibold text-amber-900">Irreversible action</h3>
              <p className="mt-1 text-sm text-amber-800">
                Once issued, this prescription cannot be edited or deleted. Please review all details carefully before submitting.
              </p>
            </div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Medications */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gray-900">Medications</h2>
              <button
                type="button"
                onClick={handleAddMedication}
                className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
              >
                + Add medication
              </button>
            </div>
            <div className="space-y-3">
              {medications.map((medication, index) => (
                <MedicationRow
                  key={index}
                  medication={medication}
                  index={index}
                  onChange={handleMedicationChange}
                  onRemove={handleRemoveMedication}
                  canRemove={medications.length > 1}
                />
              ))}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label htmlFor="notes" className="block text-sm font-medium text-gray-700">
              Additional notes (optional)
            </label>
            <textarea
              id="notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Return for follow-up in 7 days"
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {/* Error */}
          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              {error}
            </div>
          )}

          {/* Submit */}
          <div className="flex gap-3">
            <Link
              to={`/consultations/${consultation.id}`}
              className="flex-1 rounded-md border border-gray-300 bg-white px-4 py-2 text-center text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {isSubmitting ? 'Issuing…' : 'Issue prescription'}
            </button>
          </div>
        </form>

        {/* Confirmation dialog */}
        <ConfirmDialog
          isOpen={showConfirmDialog}
          onCancel={() => setShowConfirmDialog(false)}
          onConfirm={handleConfirmIssue}
          isSubmitting={isSubmitting}
          medications={medications.filter((m) => m.name.trim())}
        />
      </div>
    </div>
  );
}