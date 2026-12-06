import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import VerifiedPrescriptionCard from '../components/VerifiedPrescriptionCard.jsx';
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
      .then(({ data }) => !cancelled && setPrescription(data))
      .catch((err) => {
        if (cancelled) return;
        setError(err.response?.status === 404
          ? 'This prescription was not found, or you do not have access to it.'
          : getErrorMessage(err, 'Could not load this prescription.'));
      })
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [id]);

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-4 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link to={user ? roleHome(user.role) : '/'} className="text-sm font-semibold text-teal-800 underline">
          ← Back
        </Link>
        {prescription && (
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-md bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2"
          >
            Print / Save as PDF
          </button>
        )}
      </div>

      {loading && <p role="status" className="text-sm text-gray-600">Loading prescription…</p>}
      {error && <p role="alert" className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {prescription && <VerifiedPrescriptionCard prescription={prescription} />}
    </main>
  );
}
