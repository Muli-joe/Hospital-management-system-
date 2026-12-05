import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const LINKS_BY_ROLE = {
  PATIENT: [{ to: '/dashboard', label: 'My dashboard' }],
  DOCTOR: [{ to: '/doctor/queue', label: 'Patient queue' }],
  ADMIN: [
    { to: '/admin/doctors', label: 'Doctors' },
    { to: '/admin/departments', label: 'Departments' },
    { to: '/admin/payments', label: 'Payments' },
  ],
};

const linkClass = ({ isActive }) =>
  `rounded px-2 py-1 text-sm hover:bg-teal-50 focus:outline-none focus:ring-2 focus:ring-teal-500 ${
    isActive ? 'font-semibold text-teal-800' : 'text-gray-700'
  }`;

export default function Navbar() {
  const { user, loading, logout } = useAuth();
  const roleLinks = user ? LINKS_BY_ROLE[user.role] ?? [] : [];

  return (
    <nav aria-label="Main" className="border-b bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <Link to="/" className="mr-2 text-lg font-bold text-teal-800">
          🏥 Online Hospital
        </Link>

        <NavLink to="/" end className={linkClass}>Home</NavLink>
        <NavLink to="/prescriptions/verify" className={linkClass}>Verify prescription</NavLink>
        {roleLinks.map((l) => (
          <NavLink key={l.to} to={l.to} className={linkClass}>{l.label}</NavLink>
        ))}

        <div className="ml-auto flex items-center gap-3">
          {loading ? null : user ? (
            <>
              <span className="text-sm text-gray-600">
                {user.name} <span className="text-xs uppercase text-gray-400">({user.role})</span>
              </span>
              <button
                type="button"
                onClick={logout}
                className="rounded border px-3 py-1 text-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={linkClass}>Log in</NavLink>
              <Link
                to="/register"
                className="rounded bg-teal-700 px-3 py-1 text-sm font-semibold text-white hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2"
              >
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
