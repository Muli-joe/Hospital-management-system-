import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { formatDateTime } from '../utils/dates.js';

// Public page: anyone (e.g. a pharmacist) can check a prescription code without logging in.
export default function VerifyPrescriptionPage() {
  const { code } = useParams();
  const navigate = useNavigate();
  const [input, setInput] = useState(code ?? '');
  const [state, setState] = useState({ status: 'idle', data: null }); // idle | loading | valid | invalid | error

  useEffect(() => {
    if (!code) {
      setState({ status: 'idle', data: null });
      return undefined;
    }
    setInput(code);
    let cancelled = false;
    setState({ status: 'loading', data: null });
    axiosClient
      .get(`/prescriptions/verify/${encodeURIComponent(code)}`)
      .then(({ data }) => {
        if (cancelled) return;
        // Accept either { valid: true, ... } or a plain record.
        setState(data?.valid === false ? { status: 'invalid', data: null } : { status: 'valid', data });
      })
      .catch((err) => {
        if (cancelled) return;
        const notFound = err.response && [400, 404].includes(err.response.status);
        setState({ status: notFound ? 'invalid' : 'error', data: null });
      });
    return () => { cancelled = true; };
  }, [code]);

  function onSubmit(e) {
    e.preventDefault();
    const trimmed = input.trim();
    if (trimmed) navigate(`/prescriptions/verify/${encodeURIComponent(trimmed)}`);
  }

  const { status, data } = state;

  return (
    <main className="mx-auto max-w-lg space-y-6 p-4 sm:p-8">
      <header>
        <h1 className="text-2xl font-bold">Verify a prescription</h1>
        <p className="text-sm text-gray-600">
          Enter the verification code printed on the prescription, or scan its QR code. No login needed.
        </p>
      </header>

      <form onSubmit={onSubmit} className="flex gap-2">
        <label htmlFor="rx-code" className="sr-only">Verification code</label>
        <input
          id="rx-code"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Verification code"
          autoComplete="off"
          spellCheck="false"
          className="flex-1 rounded-md border px-3 py-2 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
        />
        <button
          type="submit"
          disabled={!input.trim() || status === 'loading'}
          className="rounded-md bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2"
        >
          Verify
        </button>
      </form>

      {status === 'loading' && <p role="status" className="text-sm text-gray-600">Checking…</p>}

      {status === 'valid' && (
        <section role="status" className="rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-emerald-900">
          <p className="text-lg font-bold">✔ Valid prescription</p>
          <p className="text-sm">This prescription was issued by Online Hospital and has not been altered.</p>
          <dl className="mt-3 space-y-1 text-sm">
            {data.doctorName && <div><dt className="inline font-semibold">Issued by: </dt><dd className="inline">{data.doctorName}</dd></div>}
            {data.doctor?.name && <div><dt className="inline font-semibold">Issued by: </dt><dd className="inline">{data.doctor.name}</dd></div>}
            {data.issuedAt && <div><dt className="inline font-semibold">Date: </dt><dd className="inline">{formatDateTime(data.issuedAt)}</dd></div>}
            {data.medication && <div><dt className="inline font-semibold">Medication: </dt><dd className="inline">{data.medication}</dd></div>}
            {data.dosage && <div><dt className="inline font-semibold">Dosage: </dt><dd className="inline">{data.dosage}</dd></div>}
          </dl>
        </section>
      )}

      {status === 'invalid' && (
        <section role="alert" className="rounded-lg border border-red-300 bg-red-50 p-4 text-red-900">
          <p className="text-lg font-bold">✖ Not a valid prescription</p>
          <p className="text-sm">
            We could not find this code. Check it for typing mistakes. If it still fails, do not dispense and
            contact the hospital.
          </p>
        </section>
      )}

      {status === 'error' && (
        <p role="alert" className="rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          We could not reach the server to check this code. Please try again.
        </p>
      )}
    </main>
  );
}
