/**
 * StatusBadge — MedConnect semantic status indicator.
 *
 * Usage:
 *   <StatusBadge status="PAID" />
 *   <StatusBadge status="PHYSICAL_VISIT_RECOMMENDED" />
 *   <StatusBadge status="PENDING" label="Awaiting payment" />
 *
 * Statuses are grouped by domain (payment, consultation, prescription, doctor)
 * but all share the same semantic color language so the UI stays consistent.
 */

const STATUS_CONFIG = {
  /* ----------------------------- Payment statuses ----------------------------- */
  PAID: {
    label: 'Paid',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  PENDING: {
    label: 'Pending',
    classes: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  FAILED: {
    label: 'Failed',
    classes: 'bg-rose-50 text-rose-700 border-rose-200',
  },

  /* --------------------------- Consultation statuses --------------------------- */
  OPEN: {
    label: 'Open',
    classes: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  IN_REVIEW: {
    label: 'In review',
    classes: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  PHYSICAL_VISIT_RECOMMENDED: {
    label: 'Physical visit recommended',
    classes: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  PHYSICAL_VISIT: {
    label: 'Physical visit recommended',
    classes: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  CLOSED: {
    label: 'Closed',
    classes: 'bg-slate-100 text-slate-600 border-slate-200',
  },

  /* --------------------------- Prescription statuses --------------------------- */
  VERIFIED: {
    label: 'Verified',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  REVOKED: {
    label: 'Revoked',
    classes: 'bg-rose-50 text-rose-700 border-rose-200',
  },

  /* ------------------------------ Doctor statuses ------------------------------ */
  ACTIVE: {
    label: 'Active',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  INACTIVE: {
    label: 'Inactive',
    classes: 'bg-slate-100 text-slate-600 border-slate-200',
  },
};

const FALLBACK_CONFIG = {
  label: 'Unknown',
  classes: 'bg-slate-100 text-slate-600 border-slate-200',
};

export default function StatusBadge({ status, label, className = '' }) {
  const config = STATUS_CONFIG[status] || FALLBACK_CONFIG;
  const displayLabel = label || config.label;

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${config.classes} ${className}`}
    >
      {displayLabel}
    </span>
  );
}