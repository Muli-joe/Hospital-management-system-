const dateTime = new Intl.DateTimeFormat('en-KE', { dateStyle: 'medium', timeStyle: 'short' });

export function formatDateTime(value) {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '' : dateTime.format(d);
}
