
import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../utils/errors.js';
import { roleHome } from '../utils/roleHome.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(form) {
  const errors = {};

  if (!form.email.trim()) {
    errors.email = 'Email is required.';
  } else if (!EMAIL_RE.test(form.email.trim())) {
    errors.email = 'Enter a valid email address.';
  }

  if (!form.password) {
    errors.password = 'Password is required.';
  } else if (form.password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  }

  return errors;
}

export default function LoginPage() {
  const { user, login, loading } = useAuth();
  const location = useLocation();

  const redirectMessage = location.state?.message;

  const [form, setForm] = useState({
    email: '',
    password: '',
  });

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  if (loading) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50">
      <p className="text-sm font-medium text-gray-600">
        Checking your session...
      </p>
    </div>
  );
}

  if (user) {
    return <Navigate to={roleHome(user.role)} replace />;
  }

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));

    setErrors((current) => ({
      ...current,
      [name]: '',
    }));

    setServerError('');
  };

  async function handleSubmit(event) {
    event.preventDefault();

    const validationErrors = validate(form);
    setErrors(validationErrors);
    setServerError('');

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setSubmitting(true);

    try {
      await login({
        email: form.email.trim(),
        password: form.password,
      });
    } catch (error) {
      setServerError(
        getErrorMessage(error, 'Could not log in. Please check your details and try again.')
      );
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Branding panel */}
      <div className="hidden w-1/2 flex-col justify-between bg-gradient-to-br from-teal-700 via-teal-800 to-slate-900 p-12 text-white lg:flex">
        <Link to="/" className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
            <svg
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.5}
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
          </div>
          <div>
            <span className="block text-lg font-bold">
              MedConnect Hospital
            </span>
            <span className="text-xs text-teal-100">
              Online healthcare services
            </span>
          </div>
        </Link>

        <div className="max-w-lg space-y-6">
          <span className="inline-flex rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold tracking-wide text-teal-100">
            YOUR HEALTH, OUR PRIORITY
          </span>

          <h1 className="text-4xl font-bold leading-tight xl:text-5xl">
            Healthcare that fits into your life.
          </h1>

          <p className="max-w-md text-base leading-7 text-teal-50">
            Access consultations, communicate with healthcare professionals,
            receive prescriptions and manage your healthcare journey through
            one convenient platform.
          </p>

          <div className="grid grid-cols-2 gap-4 pt-4">
            <div className="rounded-xl border border-white/15 bg-white/10 p-4">
              <p className="text-sm font-semibold">Convenient care</p>
              <p className="mt-1 text-xs leading-5 text-teal-100">
                Access healthcare services online.
              </p>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/10 p-4">
              <p className="text-sm font-semibold">Secure access</p>
              <p className="mt-1 text-xs leading-5 text-teal-100">
                Your account is protected by authentication.
              </p>
            </div>
          </div>
        </div>

        <p className="text-xs text-teal-100">
          © 2026 MedConnect Hospital
        </p>
      </div>

      {/* Login form */}
      <div className="flex w-full items-center justify-center px-6 py-12 lg:w-1/2">
        <div className="w-full max-w-md">
          {/* Mobile brand */}
          <Link to="/" className="mb-10 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white">
              <svg
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.5}
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
            </div>
            <div>
              <span className="block text-base font-bold text-gray-900">
                MedConnect Hospital
              </span>
              <span className="text-xs text-gray-500">
                Online healthcare services
              </span>
            </div>
          </Link>

          <div className="mb-8">
            <p className="mb-2 text-xs font-bold uppercase tracking-widest text-teal-700">
              Welcome back
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-gray-900">
              Sign in to your account
            </h2>
            <p className="mt-2 text-sm leading-6 text-gray-600">
              Enter your account details to continue to your healthcare dashboard.
            </p>
          </div>

          {redirectMessage && (
            <div
              className="mb-5 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800"
              role="status"
            >
              {redirectMessage}
            </div>
          )}

          {serverError && (
            <div
              className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
              role="alert"
            >
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-sm font-semibold text-gray-700"
              >
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={handleChange}
                aria-invalid={!!errors.email}
                className={`block w-full rounded-lg border px-4 py-3 text-sm outline-none transition focus:ring-2 ${
                  errors.email
                    ? 'border-red-300 focus:border-red-500 focus:ring-red-100'
                    : 'border-gray-300 focus:border-teal-500 focus:ring-teal-100'
                }`}
                placeholder="you@example.com"
                disabled={submitting}
              />
              {errors.email && (
                <p className="mt-1 text-xs text-red-600" role="alert">
                  {errors.email}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-sm font-semibold text-gray-700"
              >
                Password
              </label>

              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={form.password}
                  onChange={handleChange}
                  aria-invalid={!!errors.password}
                  className={`block w-full rounded-lg border px-4 py-3 pr-16 text-sm outline-none transition focus:ring-2 ${
                    errors.password
                      ? 'border-red-300 focus:border-red-500 focus:ring-red-100'
                      : 'border-gray-300 focus:border-teal-500 focus:ring-teal-100'
                  }`}
                  placeholder="Enter your password"
                  disabled={submitting}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-teal-700"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>

              {errors.password && (
                <p className="mt-1 text-xs text-red-600" role="alert">
                  {errors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center rounded-lg bg-teal-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-gray-600">
            Don't have an account?{' '}
            <Link
              to="/register"
              className="font-semibold text-teal-700 hover:text-teal-800"
            >
              Create an account
            </Link>
          </p>

          <p className="mt-5 text-center text-xs text-gray-400">
            <Link to="/" className="hover:text-teal-700">
              Return to homepage
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
