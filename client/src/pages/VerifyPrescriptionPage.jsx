import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import VerifiedPrescriptionCard from '../components/VerifiedPrescriptionCard';
import { formatDateTime } from '../utils/domain';
import { verifyPrescription } from '../api/mockData';

export default function VerifyPrescriptionPage() {
  const { code } = useParams();
  const navigate = useNavigate();

  const [inputCode, setInputCode] = useState(code || '');
  const [prescription, setPrescription] = useState(null);
  const [isVerified, setIsVerified] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  // Auto-verify if code is in URL
  useEffect(() => {
    if (code) {
      handleVerify(code);
    }
  }, [code]);

  const handleVerify = useCallback(
    async (codeToVerify) => {
      const trimmedCode = (codeToVerify || inputCode).trim().toUpperCase();
      if (!trimmedCode) {
        setError('Please enter a verification code.');
        return;
      }

      // Basic validation: code should be at least 8 characters
      if (trimmedCode.length < 8) {
        setError('Verification code is too short. Please check and try again.');
        return;
      }

      setIsLoading(true);
      setError('');
      setHasSearched(true);

      try {
        const { data } = await verifyPrescription(trimmedCode);
        if (data.prescription) {
          setPrescription(data.prescription);
          setIsVerified(true);
          // Update URL to include the code (for shareability)
          if (!code) {
            navigate(`/prescriptions/verify/${trimmedCode}`, { replace: true });
          }
        } else {
          setPrescription(null);
          setIsVerified(false);
        }
      } catch (err) {
        setError(err?.message || 'Could not verify prescription. Please try again.');
        setPrescription(null);
        setIsVerified(false);
      } finally {
        setIsLoading(false);
      }
    },
    [inputCode, code, navigate]
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    handleVerify();
  };

  const handleClear = () => {
    setInputCode('');
    setPrescription(null);
    setIsVerified(false);
    setError('');
    setHasSearched(false);
    if (code) {
      navigate('/prescriptions/verify', { replace: true });
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-6 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-100">
            <svg className="h-8 w-8 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </div>
          <h1 className="mt-4 text-2xl font-bold text-gray-900">Verify a prescription</h1>
          <p className="mt-2 text-sm text-gray-600">
            Enter the verification code from a prescription to confirm its authenticity.
          </p>
        </div>

        {/* Search form */}
        <div className="mx-auto max-w-xl">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="verification-code" className="block text-sm font-medium text-gray-700">
                Verification code
              </label>
              <input
                id="verification-code"
                type="text"
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value.toUpperCase())}
                placeholder="e.g. HOSP-7K4M2Q"
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2.5 text-center font-mono text-lg tracking-wider shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                disabled={isLoading}
                autoComplete="off"
              />
              <p className="mt-1.5 text-xs text-gray-500">
                The code is printed on the prescription statement (e.g. HOSP-XXXXXX).
              </p>
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={isLoading || !inputCode.trim()}
                className="flex-1 rounded-md bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
              >
                {isLoading ? 'Verifying…' : 'Verify'}
              </button>
              {hasSearched && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="rounded-md border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Clear
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Error */}
        {error && (
          <div className="mx-auto mt-6 max-w-xl rounded-md border border-red-200 bg-red-50 p-4 text-center">
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        {/* Loading */}
        {isLoading && (
          <div className="mt-8 text-center">
            <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
            <p className="mt-4 text-sm text-gray-600">Verifying prescription…</p>
          </div>
        )}

        {/* Not found */}
        {!isLoading && hasSearched && !isVerified && !error && (
          <div className="mx-auto mt-8 max-w-xl rounded-lg border-2 border-amber-300 bg-amber-50 p-6 text-center">
            <svg className="mx-auto h-12 w-12 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <h2 className="mt-4 text-lg font-semibold text-amber-900">Prescription not found</h2>
            <p className="mt-2 text-sm text-amber-800">
              No prescription matches the code <span className="font-mono font-bold">{inputCode}</span>.
              Please double-check the code and try again.
            </p>
            <div className="mt-4 rounded-md bg-white p-3 text-left">
              <p className="text-xs font-medium text-gray-700">Possible reasons:</p>
              <ul className="mt-1 list-inside list-disc text-xs text-gray-600">
                <li>The code was entered incorrectly</li>
                <li>The prescription has not been issued yet</li>
                <li>The prescription was revoked by the hospital</li>
              </ul>
            </div>
            <p className="mt-4 text-xs text-amber-700">
              If you believe this is an error, contact the hospital directly with the prescription details.
            </p>
          </div>
        )}

        {/* Verified prescription */}
        {!isLoading && isVerified && prescription && (
          <div className="mt-8">
            {/* Success banner */}
            <div className="mb-6 rounded-lg border-2 border-green-300 bg-green-50 p-4">
              <div className="flex items-start gap-3">
                <svg className="mt-0.5 h-6 w-6 flex-shrink-0 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div className="flex-1">
                  <h3 className="font-semibold text-green-900">Prescription verified</h3>
                  <p className="mt-1 text-sm text-green-800">
                    This is a valid prescription issued by {prescription.hospitalName || 'the hospital'} on{' '}
                    {formatDateTime(prescription.issuedDate)}.
                  </p>
                  {prescription.status === 'REVOKED' && (
                    <p className="mt-2 rounded-md bg-red-100 p-2 text-sm font-medium text-red-800">
                      ⚠️ This prescription has been revoked and is no longer valid.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Prescription card */}
            <VerifiedPrescriptionCard prescription={prescription} />

            {/* Share link */}
            <div className="mt-6 rounded-lg border border-gray-200 bg-white p-4">
              <p className="text-sm font-medium text-gray-700">Share this verification</p>
              <p className="mt-1 text-xs text-gray-600">
                Anyone with this link can verify the prescription without logging in.
              </p>
              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={`${window.location.origin}/prescriptions/verify/${prescription.verificationCode}`}
                  className="flex-1 rounded-md border border-gray-300 bg-gray-50 px-3 py-2 font-mono text-xs"
                  onClick={(e) => e.target.select()}
                />
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(
                      `${window.location.origin}/prescriptions/verify/${prescription.verificationCode}`
                    );
                    alert('Link copied to clipboard!');
                  }}
                  className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                  Copy link
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Help section */}
        {!hasSearched && (
          <div className="mx-auto mt-8 max-w-xl rounded-lg border border-gray-200 bg-white p-6">
            <h2 className="text-sm font-semibold text-gray-900">Where do I find the verification code?</h2>
            <p className="mt-2 text-sm text-gray-600">
              The verification code is printed on every prescription statement issued by the hospital.
              It appears at the top of the document in the format <span className="font-mono">HOSP-XXXXXX</span>.
            </p>
            <div className="mt-4 rounded-md bg-gray-50 p-3">
              <p className="text-xs font-medium text-gray-700">Example prescription statement:</p>
              <div className="mt-2 rounded border border-gray-300 bg-white p-3">
                <div className="flex items-center justify-between border-b border-gray-200 pb-2">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded bg-blue-600 text-xs font-bold text-white">
                      +
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-gray-900">Hospital Name</p>
                      <p className="text-xs text-gray-500">Verified Prescription</p>
                    </div>
                  </div>
                  <span className="rounded-full border border-green-300 bg-green-50 px-2 py-0.5 text-xs font-semibold text-green-700">
                    Verified
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <p className="text-gray-500">Verification Code</p>
                    <p className="font-mono font-bold text-blue-600">HOSP-7K4M2Q</p>
                  </div>
                  <div>
                    <p className="text-gray-500">Issued Date</p>
                    <p className="font-medium text-gray-900">05 Dec 2026</p>
                  </div>
                </div>
              </div>
            </div>
            <p className="mt-4 text-xs text-gray-500">
              If you don't have a physical copy, ask your doctor or the hospital to provide the verification code.
            </p>
          </div>
        )}

        {/* Footer links */}
        <div className="mt-8 text-center">
          <Link to="/" className="text-sm font-medium text-blue-600 hover:text-blue-700">
            ← Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}