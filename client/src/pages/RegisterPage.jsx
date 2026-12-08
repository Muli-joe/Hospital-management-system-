
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../utils/errors.js';
import { roleHome } from '../utils/roleHome.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(form) {
  const errors = {};

  if (form.name.trim().length < 2) {
    errors.name = 'Enter your full name (at least 2 characters).';
  }

  if (!form.email.trim()) {
    errors.email = 'Email is required.';
  } else if (!EMAIL_RE.test(form.email.trim())) {
    errors.email = 'Enter a valid email address.';
  }

  if (form.password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  } else if (form.password.length > 72) {
    errors.password = 'Password must be 72 characters or fewer.';
  }

  if (form.confirmPassword !== form.password) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}

export default function RegisterPage() {
  const { user, register, loading } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'PATIENT',
  });

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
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
    setSuccessMessage('');

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setSubmitting(true);

    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
      });

      setSuccessMessage(
        'Account created successfully! Redirecting you to sign in...'
      );

      setForm({
        name: '',
        email: '',
        password: '',
        confirmPassword: '',
        role: 'PATIENT',
      });

      setTimeout(() => {
        navigate('/login', {
          state: {
            message: 'Registration successful! Please sign in with your new account.',
          },
        });
      }, 1500);
    } catch (error) {
      setServerError(
        getErrorMessage(error, 'Could not create your account. Please try again.')
      );
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
      <div className="w-full max-w-md">
        {/* Brand */}
        <Link to="/" className="mb-8 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-600 text-white shadow-md">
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
            <span className="block text-lg font-bold text-gray-900">
              MedConnect Hospital
            </span>
            <span className="text-xs text-gray-500">
              Online healthcare services
            </span>
          </div>
        </Link>

        <div className="mb-7">
          <h1 className="text-2xl font-bold text-gray-900">
            Create your account
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            Join our online hospital platform to access consultations and prescriptions.
          </p>
        </div>

        {successMessage && (
          <div
            className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800"
            role="status"
          >
            {successMessage}
          </div>
        )}

        {serverError && (
          <div
            className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
            role="alert"
          >
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {/* Full name */}
          <div>
            <label
              htmlFor="name"
              className="mb-1.5 block text-sm font-medium text-gray-700"
            >
              Full name
            </label>
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              value={form.name}
              onChange={handleChange}
              aria-invalid={!!errors.name}
              className={`block w-full rounded-lg border px-3 py-2.5 text-sm focus:outline-none focus:ring-2 ${
                errors.name
                  ? 'border-red-300 focus:ring-red-200'
                  : 'border-gray-300 focus:border-teal-500 focus:ring-teal-100'
              }`}
              placeholder="Your full name"
              disabled={submitting || !!successMessage}
            />
            {errors.name && (
              <p className="mt-1 text-xs text-red-600" role="alert">
                {errors.name}
              </p>
            )}
          </div>

          {/* Email */}
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-sm font-medium text-gray-700"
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
              className={`block w-full rounded-lg border px-3 py-2.5 text-sm focus:outline-none focus:ring-2 ${
                errors.email
                  ? 'border-red-300 focus:ring-red-200'
                  : 'border-gray-300 focus:border-teal-500 focus:ring-teal-100'
              }`}
              placeholder="you@example.com"
              disabled={submitting || !!successMessage}
            />
            {errors.email && (
              <p className="mt-1 text-xs text-red-600" role="alert">
                {errors.email}
              </p>
            )}
          </div>

          {/* Account role */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              I am registering as a...
            </label>

            <div className="grid grid-cols-2 gap-3">
              {['PATIENT', 'DOCTOR'].map((role) => (
                <label
                  key={role}
                  className={`flex cursor-pointer items-center justify-center rounded-lg border-2 px-3 py-3 text-sm font-semibold transition-colors ${
                    form.role === role
                      ? 'border-teal-600 bg-teal-50 text-teal-700'
                      : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="role"
                    value={role}
                    checked={form.role === role}
                    onChange={handleChange}
                    className="sr-only"
                    disabled={submitting || !!successMessage}
                  />
                  {role === 'PATIENT' ? 'Patient' : 'Doctor'}
                </label>
              ))}
            </div>

            <p className="mt-2 text-xs text-gray-500">
              Administrator accounts are created by existing administrators.
            </p>
          </div>

          {/* Password */}
          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-sm font-medium text-gray-700"
            >
              Password
            </label>

            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={form.password}
                onChange={handleChange}
                aria-invalid={!!errors.password}
                className={`block w-full rounded-lg border px-3 py-2.5 pr-16 text-sm focus:outline-none focus:ring-2 ${
                  errors.password
                    ? 'border-red-300 focus:ring-red-200'
                    : 'border-gray-300 focus:border-teal-500 focus:ring-teal-100'
                }`}
                placeholder="At least 8 characters"
                disabled={submitting || !!successMessage}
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

          {/* Confirm password */}
          <div>
            <label
              htmlFor="confirmPassword"
              className="mb-1.5 block text-sm font-medium text-gray-700"
            >
              Confirm password
            </label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={handleChange}
              aria-invalid={!!errors.confirmPassword}
              className={`block w-full rounded-lg border px-3 py-2.5 text-sm focus:outline-none focus:ring-2 ${
                errors.confirmPassword
                  ? 'border-red-300 focus:ring-red-200'
                  : 'border-gray-300 focus:border-teal-500 focus:ring-teal-100'
              }`}
              placeholder="Re-enter your password"
              disabled={submitting || !!successMessage}
            />
            {errors.confirmPassword && (
              <p className="mt-1 text-xs text-red-600" role="alert">
                {errors.confirmPassword}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting || !!successMessage}
            className="flex w-full items-center justify-center rounded-lg bg-teal-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-600">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-teal-700 hover:text-teal-800"
          >
            Sign in
          </Link>
        </p>

        <p className="mt-5 text-center text-xs text-gray-400">
          <Link to="/" className="hover:text-teal-700">
            Return to homepage
          </Link>
        </p>
      </div>
    </div>
  );
}
