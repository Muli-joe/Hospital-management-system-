/**
 * Domain constants + formatting helpers.
 * Keep all status labels/colors here so patient, doctor, and admin views stay consistent.
 */

export const CONSULTATION_STATUS = {
  OPEN: {
    label: 'Open',
    badge: 'border-blue-200 bg-blue-50 text-blue-700',
    hint: 'Waiting for a doctor to pick up your consultation.',
  },
  IN_REVIEW: {
    label: 'In review',
    badge: 'border-indigo-200 bg-indigo-50 text-indigo-700',
    hint: 'A doctor is reviewing your symptoms.',
  },
  PHYSICAL_VISIT_RECOMMENDED: {
    label: 'Physical visit recommended',
    badge: 'border-amber-300 bg-amber-50 text-amber-800',
    hint: 'The doctor advises an in-person hospital visit for examination.',
  },
  CLOSED: {
    label: 'Closed',
    badge: 'border-gray-200 bg-gray-100 text-gray-600',
    hint: 'This consultation has been closed.',
  },
};

export const PAYMENT_STATUS = {
  PENDING: {
    label: 'Payment pending',
    badge: 'border-amber-300 bg-amber-50 text-amber-800',
  },
  PAID: {
    label: 'Paid',
    badge: 'border-green-200 bg-green-50 text-green-700',
  },
  FAILED: {
    label: 'Payment failed',
    badge: 'border-red-200 bg-red-50 text-red-700',
  },
};

const UNKNOWN_STATUS = {
  label: 'Unknown',
  badge: 'border-gray-200 bg-gray-100 text-gray-600',
  hint: '',
};

export const consultationMeta = (status) => CONSULTATION_STATUS[status] || UNKNOWN_STATUS;
export const paymentMeta = (status) => PAYMENT_STATUS[status] || UNKNOWN_STATUS;

export const isEscalated = (status) => status === 'PHYSICAL_VISIT_RECOMMENDED';
export const isActiveConsultation = (status) => status !== 'CLOSED';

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