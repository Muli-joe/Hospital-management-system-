/**
 * Domain constants + formatting helpers.
 * Status LABELS and HINTS live here. Status COLORS live in StatusBadge.jsx.
 */

export const CONSULTATION_STATUS = {
  IN_PROGRESS: { label: 'In progress', hint: 'Your doctor is reviewing your case.' },
  COMPLETED: { label: 'Completed', hint: 'This consultation is complete.' },
  CANCELLED: { label: 'Cancelled', hint: 'This consultation was cancelled.' },
  OPEN: {
    label: 'Open',
    hint: 'Waiting for a doctor to pick up your consultation.',
  },
  IN_REVIEW: {
    label: 'In review',
    hint: 'A doctor is reviewing your symptoms.',
  },
  PHYSICAL_VISIT_RECOMMENDED: {
    label: 'Physical visit recommended',
    hint: 'The doctor advises an in-person hospital visit for examination.',
  },
  PHYSICAL_VISIT: {
    label: 'Physical visit recommended',
    hint: 'The doctor advises an in-person hospital visit for examination.',
  },
  CLOSED: {
    label: 'Closed',
    hint: 'This consultation has been closed.',
  },
};

export const PAYMENT_STATUS = {
  PENDING: {
    label: 'Payment pending',
    hint: 'Payment is required before the doctor can review your case.',
  },
  PAID: {
    label: 'Paid',
    hint: 'Payment confirmed. Your doctor can now review your case.',
  },
  FAILED: {
    label: 'Payment failed',
    hint: 'Your payment could not be processed. Please retry.',
  },
};

export const PRESCRIPTION_STATUS = {
  VERIFIED: {
    label: 'Verified',
    hint: 'This prescription has been verified by the hospital.',
  },
  REVOKED: {
    label: 'Revoked',
    hint: 'This prescription has been revoked and is no longer valid.',
  },
};

export const DOCTOR_STATUS = {
  ACTIVE: {
    label: 'Active',
    hint: 'Doctor is currently available for consultations.',
  },
  INACTIVE: {
    label: 'Inactive',
    hint: 'Doctor is not currently available.',
  },
};

const BADGE = {
  OPEN: 'border-sky-200 bg-sky-50 text-sky-700',
  IN_REVIEW: 'border-blue-200 bg-blue-50 text-blue-700',
  IN_PROGRESS: 'border-blue-200 bg-blue-50 text-blue-700',
  PHYSICAL_VISIT_RECOMMENDED: 'border-amber-200 bg-amber-50 text-amber-800',
  PHYSICAL_VISIT: 'border-amber-200 bg-amber-50 text-amber-800',
  COMPLETED: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  CANCELLED: 'border-slate-200 bg-slate-100 text-slate-600',
  CLOSED: 'border-slate-200 bg-slate-100 text-slate-600',
  PENDING: 'border-amber-200 bg-amber-50 text-amber-800',
  PAID: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  FAILED: 'border-rose-200 bg-rose-50 text-rose-700',
  UNKNOWN: 'border-slate-200 bg-slate-100 text-slate-600',
};

const UNKNOWN_STATUS = {
  label: 'Unknown',
  hint: '',
};

export const consultationMeta = (status) => ({ ...(CONSULTATION_STATUS[status] || UNKNOWN_STATUS), badge: BADGE[status] || BADGE.UNKNOWN });
export const paymentMeta = (status) => ({ ...(PAYMENT_STATUS[status] || UNKNOWN_STATUS), badge: BADGE[status] || BADGE.UNKNOWN });
export const prescriptionMeta = (status) => PRESCRIPTION_STATUS[status] || UNKNOWN_STATUS;
export const doctorMeta = (status) => DOCTOR_STATUS[status] || UNKNOWN_STATUS;

export const isEscalated = (status) =>
  status === 'PHYSICAL_VISIT_RECOMMENDED' || status === 'PHYSICAL_VISIT';
export const isActiveConsultation = (status) => !['COMPLETED', 'CANCELLED', 'CLOSED'].includes(status);

/** Tolerates raw arrays, { data: [] }, or { departments: [] } / { consultations: [] } etc. */
export const asList = (payload, key) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.[key])) return payload[key];
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

export const formatKES = (amount) => {
  const value = Number(amount);
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    minimumFractionDigits: 0,
  }).format(value);
};

export const formatDateTime = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const formatRelative = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(value);
};