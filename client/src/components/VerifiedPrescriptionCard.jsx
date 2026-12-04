import { useState } from 'react';

/**
 * VerifiedPrescriptionCard component (M-Pesa Statement Style)
 * @param {Object} props
 * @param {Object} props.prescription - Prescription data
 * @param {string} props.prescription.id - Prescription ID
 * @param {string} props.prescription.verificationCode - Unique verification code
 * @param {string} props.prescription.issuedDate - Issue date
 * @param {string} props.prescription.patientName - Patient name
 * @param {string} props.prescription.doctorName - Doctor name
 * @param {string} props.prescription.department - Department name
 * @param {string} props.prescription.hospitalName - Hospital name
 * @param {Array} props.prescription.medications - [{ name, dosage, instructions }]
 * @param {string} props.prescription.hospitalStampUrl - Hospital stamp/logo URL
 * @param {string} props.prescription.status - 'VERIFIED' | 'PENDING' | 'REVOKED'
 * @param {string} props.prescription.notes - Additional notes
 */
export default function VerifiedPrescriptionCard({ prescription }) {
  const [isPrinting, setIsPrinting] = useState(false);

  const {
    id,
    verificationCode,
    issuedDate,
    patientName,
    doctorName,
    department,
    hospitalName = 'Online Hospital',
    medications = [],
    hospitalStampUrl,
    status = 'VERIFIED',
    notes,
  } = prescription;

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusBadge = () => {
    const statusConfig = {
      VERIFIED: { bg: 'bg-green-100', text: 'text-green-700', border: 'border-green-300', label: 'Verified' },
      PENDING: { bg: 'bg-amber-100', text: 'text-amber-700', border: 'border-amber-300', label: 'Pending' },
      REVOKED: { bg: 'bg-red-100', text: 'text-red-700', border: 'border-red-300', label: 'Revoked' },
    };
    const config = statusConfig[status] || statusConfig.VERIFIED;

    return (
      <span className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold ${config.bg} ${config.text} ${config.border}`}>
        <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
        </svg>
        {config.label}
      </span>
    );
  };

  const handlePrint = () => {
    setIsPrinting(true);
    setTimeout(() => {
      window.print();
      setIsPrinting(false);
    }, 100);
  };

  const handleDownload = () => {
    // Trigger browser print dialog (user can save as PDF)
    handlePrint();
  };

  return (
    <div className="mx-auto max-w-3xl">
      {/* Action Buttons (hidden in print) */}
      <div className="mb-4 flex items-center justify-end gap-2 print:hidden">
        <button
          onClick={handleDownload}
          disabled={isPrinting}
          className="inline-flex items-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm transition-colors hover:bg-gray-50 disabled:opacity-50"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          Download PDF
        </button>
        <button
          onClick={handlePrint}
          disabled={isPrinting}
          className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700 disabled:opacity-50"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
          </svg>
          Print
        </button>
      </div>

      {/* Prescription Statement Card */}
      <div className="overflow-hidden rounded-xl border-2 border-gray-300 bg-white shadow-lg">
        {/* Header */}
        <div className="border-b-2 border-gray-300 bg-gradient-to-r from-blue-50 to-white px-6 py-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              {hospitalStampUrl ? (
                <img src={hospitalStampUrl} alt="Hospital Logo" className="h-12 w-12 object-contain" />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-600 text-white">
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                  </svg>
                </div>
              )}
              <div>
                <h1 className="text-xl font-bold text-gray-900">{hospitalName}</h1>
                <p className="text-sm text-gray-600">Verified Medical Prescription</p>
              </div>
            </div>
            {getStatusBadge()}
          </div>
        </div>

        {/* Prescription Details */}
        <div className="space-y-4 px-6 py-5">
          {/* Meta Info Grid */}
          <div className="grid grid-cols-2 gap-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Prescription ID</p>
              <p className="mt-1 text-sm font-semibold text-gray-900">{id}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Verification Code</p>
              <p className="mt-1 text-sm font-semibold text-blue-600">{verificationCode}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Issued Date</p>
              <p className="mt-1 text-sm font-medium text-gray-900">{formatDate(issuedDate)}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Department</p>
              <p className="mt-1 text-sm font-medium text-gray-900">{department}</p>
            </div>
          </div>

          {/* Patient & Doctor Info */}
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-lg border border-gray-200 p-3">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Patient</p>
              <p className="mt-1 text-sm font-semibold text-gray-900">{patientName}</p>
            </div>
            <div className="rounded-lg border border-gray-200 p-3">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Prescribed By</p>
              <p className="mt-1 text-sm font-semibold text-gray-900">{doctorName}</p>
            </div>
          </div>

          {/* Medications Table */}
          <div>
            <h2 className="mb-3 text-sm font-semibold text-gray-900 uppercase tracking-wide">Medications</h2>
            {medications.length > 0 ? (
              <div className="overflow-hidden rounded-lg border border-gray-200">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-semibold text-gray-700 uppercase">Medication</th>
                      <th className="px-4 py-2 text-left text-xs font-semibold text-gray-700 uppercase">Dosage</th>
                      <th className="px-4 py-2 text-left text-xs font-semibold text-gray-700 uppercase">Instructions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 bg-white">
                    {medications.map((med, index) => (
                      <tr key={index}>
                        <td className="px-4 py-3 text-sm font-medium text-gray-900">{med.name}</td>
                        <td className="px-4 py-3 text-sm text-gray-700">{med.dosage}</td>
                        <td className="px-4 py-3 text-sm text-gray-700">{med.instructions}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-center text-sm text-gray-500 py-4">No medications listed</p>
            )}
          </div>

          {/* Additional Notes */}
          {notes && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
              <h3 className="text-sm font-semibold text-amber-900">Additional Notes</h3>
              <p className="mt-1 text-sm text-amber-800">{notes}</p>
            </div>
          )}

          {/* Footer */}
          <div className="border-t border-gray-200 pt-4">
            <div className="flex items-center justify-between text-xs text-gray-500">
              <p>This is a verified medical prescription issued by {hospitalName}.</p>
              <p>Verify at: /prescriptions/verify/{verificationCode}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}