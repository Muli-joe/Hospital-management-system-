// Turns an Axios error into a message that is safe and friendly to show.
export function getErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (!err?.response) return 'Cannot reach the server. Check your connection and try again.';
  const message = err.response.data?.message;
  if (Array.isArray(message)) return message.join(' ');
  return message || fallback;
}
