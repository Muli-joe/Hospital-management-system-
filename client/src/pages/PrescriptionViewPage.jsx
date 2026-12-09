
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import VerifiedPrescriptionCard from '../components/VerifiedPrescriptionCard.jsx';
import BackButton from '../components/BackButton.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../utils/errors.js';
import { roleHome } from '../utils/roleHome.js';

export default function PrescriptionViewPage() {
  const { id } = useParams();
  const { user } = useAuth();

  const [prescription, setPrescription] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setError('');

    axiosClient
      .get(`/prescriptions/${id}`)
      .then(({ data }) => {
        if (!cancelled) {
          setPrescription(data);
        }
      })
      .catch((err) => {
        if (cancelled) return;

        setError(
          err.response?.status === 404
            ? 'This prescription was not found, or you do not have access to it.'
            : getErrorMessage(err, 'Could not load this prescription.')
        );
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-4 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <BackButton
          to={user ? roleHome(user.role) : '/'}
          label="Back"
        />

        {prescription && (
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Print / Save as PDF
          </button>
        )}
      </div>

      {loading && (
        <p className="text-sm text-gray-600" role="status">
          Loading prescription…
        </p>
      )}

      {error && (
        <div
          className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          role="alert"
        >
          {error}
        </div>
      )}

      {prescription && (
        <VerifiedPrescriptionCard prescription={prescription} />
      )}
    </main>
  );
}
