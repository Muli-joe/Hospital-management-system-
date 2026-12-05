import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { formatDateTime } from '../utils/dates.js';

export const verifyUrl = (code) =>
  `${window.location.origin}/prescriptions/verify/${encodeURIComponent(code)}`;

function Row({ label, value }) {
  if (!value) return null;
  return (
    <div className="flex justify-between gap-4 border-b border-dashed border-gray-300 py-2 text-sm">
      <dt className="text-gray-500">{label}</dt>
      <dd className="text-right font-medium text-gray-900 whitespace-pre-wrap">{value}</dd>
    </div>
  );
}

// Statement-style prescription (like an M-Pesa message): clear rows, a code and a QR to verify it.
export default function VerifiedPrescriptionCard({ prescription }) {
  const [copied, setCopied] = useState(false);
  const { id, verificationCode, medication, dosage, instructions, issuedAt, doctor, consultation } = prescription;

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(verificationCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable: the code is visible to copy by hand */
    }
  }

  return (
    <article id="prescription-print" className="mx-auto max-w-md overflow-hidden rounded-lg border bg-white shadow">
      <header className="bg-emerald-700 px-5 py-4 text-white">
        <p className="text-xs uppercase tracking-widest text-emerald-100">Online Hospital</p>
        <h2 className="text-xl font-bold">Prescription</h2>
        <span className="mt-2 inline-block rounded bg-white/20 px-2 py-0.5 text-xs font-semibold">✔ VERIFIED</span>
      </header>

      <dl className="px-5 py-3">
        <Row label="Prescription no." value={id ? `RX-${String(id).padStart(6, '0')}` : null} />
        <Row label="Date issued" value={issuedAt ? formatDateTime(issuedAt) : null} />
        <Row label="Patient" value={consultation?.patient?.name} />
        <Row label="Prescribed by" value={doctor?.name ? `Dr. ${doctor.name.replace(/^Dr\.?\s*/i, '')}` : null} />
        <Row label="Medication" value={medication} />
        <Row label="Dosage" value={dosage} />
        <Row label="Instructions" value={instructions} />
      </dl>

      <section className="border-t bg-gray-50 px-5 py-4 text-center">
        <p className="text-xs uppercase tracking-wide text-gray-500">Verification code</p>
        <p className="mt-1 break-all font-mono text-lg font-bold tracking-wider text-gray-900">{verificationCode}</p>
        <button
          type="button"
          onClick={copyCode}
          className="mt-1 text-xs font-semibold text-emerald-800 underline print:hidden"
        >
          {copied ? 'Copied' : 'Copy code'}
        </button>
        <div className="mt-3 flex justify-center">
          <QRCodeSVG value={verifyUrl(verificationCode)} size={132} aria-label="QR code to verify this prescription" />
        </div>
        <p className="mt-2 text-xs text-gray-500">
          Scan the QR code or enter the code at <span className="font-mono">/prescriptions/verify</span> to confirm this
          prescription is genuine.
        </p>
      </section>
    </article>
  );
}
