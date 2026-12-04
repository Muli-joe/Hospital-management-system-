import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import VerifiedPrescriptionCard from '../components/VerifiedPrescriptionCard';
import { formatDateTime } from '../utils/domain';
import { getPrescription } from '../api/mockData';

export default function PrescriptionViewPage() {
  const { id } = useParams();
  const { user, hasRole } = useAuth();

  const [prescription, setPrescription] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadPrescription = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const { data } = await getPrescription(id);
      if (!data.prescription) {
        setError('Prescription not found.');
        return;
      }
      setPrescription(data.prescription);
    } catch (err) {
      setError(err?.message || 'Could not load prescription.');
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadPrescription();
  }, [loadPrescription]);

  // Add print-optimization class to body
  useEffect(() => {
    document.body.classList.add('print-prescription');
    return () => document.body.classList.remove('print-prescription');
  }, []);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
          <p className="mt-4 text-sm text-gray-600">Loading prescription…</p>
        </div>
      </div>
    );
  }

  if (error || !prescription) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
        <div className="w-full max-w-md rounded-lg bg-white p-8 text-center shadow-sm">
          <svg className="mx-auto h-12 w-12 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <h2 className="mt-4 text-lg font-semibold text-gray-900">
            {error || 'Prescription not found'}
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            This prescription may have been removed or the link is invalid.
          </p>
          <div className="mt-6 flex flex-col gap-2">
            <Link
              to="/dashboard"
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Go to dashboard
            </Link>
            <Link
              to="/prescriptions/verify"
              className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Verify a prescription
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Check if user has access (patient sees own, doctor/admin see all)
  const isOwner = prescription.patientId === user?.id || prescription.patientName === user?.name;
  const canView = hasRole(['DOCTOR', 'ADMIN']) || isOwner;

  if (!canView) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
        <div className="w-full max-w-md rounded-lg bg-white p-8 text-center shadow-sm">
          <svg className="mx-auto h-12 w-12 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
          <h2 className="mt-4 text-lg font-semibold text-gray-900">Access denied</h2>
          <p className="mt-2 text-sm text-gray-600">
            You do not have permission to view this prescription.
          </p>
          <Link
            to="/dashboard"
            className="mt-6 inline-block rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Go to dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        {/* Back link (hidden in print) */}
        <div className="mb-4 print:hidden">
          <Link to="/dashboard" className="text-sm font-medium text-blue-600 hover:text-blue-700">
            ← Back to dashboard
          </Link>
        </div>

        {/* Prescription info banner (hidden in print) */}
        <div className="mb-4 rounded-lg border border-blue-200 bg-blue-50 p-4 print:hidden">
          <div className="flex items-start gap-3">
            <svg className="mt-0.5 h-5 w-5 flex-shrink-0 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div className="flex-1">
              <h3 className="text-sm font-semibold text-blue-900">Verified prescription</h3>
              <p className="mt-1 text-sm text-blue-800">
                This prescription was issued by {prescription.doctorName} on{' '}
                {formatDateTime(prescription.issuedDate)}. It can be verified by anyone using the
                verification code below.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link
                  to={`/prescriptions/verify/${prescription.verificationCode}`}
                  className="inline-flex items-center gap-1.5 rounded-md border border-blue-300 bg-white px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50"
                >
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                  </svg>
                  Share verification link
                </Link>
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                >
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                  </svg>
                  Print statement
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Prescription card */}
        <VerifiedPrescriptionCard prescription={prescription} />
      </div>
    </div>
  );
}