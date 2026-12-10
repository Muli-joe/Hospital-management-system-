
import { Link } from 'react-router-dom';

export default function BackButton({
  to = '/dashboard',
  label = 'Back to dashboard',
  className = '',
}) {
  return (
    <Link
      to={to}
      className={`inline-flex items-center gap-2 text-sm font-semibold text-blue-700 transition-colors hover:text-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${className}`}
    >
      <span aria-hidden="true">←</span>
      {label}
    </Link>
  );
}
