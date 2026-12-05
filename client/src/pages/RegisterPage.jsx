import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import FormField from '../components/FormField.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../utils/errors.js';
import { roleHome } from '../utils/roleHome.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate({ name, email, password, confirm }) {
  const errors = {};
  if (name.trim().length < 2) errors.name = 'Enter your full name (at least 2 characters).';
  if (!email.trim()) errors.email = 'Email is required.';
  else if (!EMAIL_RE.test(email.trim())) errors.email = 'Enter a valid email address.';
  if (password.length < 8) errors.password = 'Password must be at least 8 characters.';
  else if (password.length > 72) errors.password = 'Password must be 72 characters or fewer.';
  if (confirm !== password) errors.confirm = 'Passwords do not match.';
  return errors;
}

export default function RegisterPage() {
  const { user, register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to={roleHome(user.role)} replace />;

  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  async function onSubmit(e) {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    setServerError('');
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      await register(form.name.trim(), form.email.trim(), form.password);
    } catch (err) {
      setServerError(getErrorMessage(err, 'Could not create your account. Please try again.'));
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto max-w-md p-4 sm:p-8">
      <h1 className="mb-1 text-2xl font-bold">Create a patient account</h1>
      <p className="mb-6 text-sm text-gray-600">Doctor accounts are created by the hospital administrator.</p>

      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {serverError && (
          <p role="alert" className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">
            {serverError}
          </p>
        )}
        <FormField id="name" name="name" label="Full name" autoComplete="name"
          value={form.name} onChange={onChange} error={errors.name} />
        <FormField id="email" name="email" type="email" label="Email" autoComplete="email"
          value={form.email} onChange={onChange} error={errors.email} />
        <FormField id="password" name="password" type="password" label="Password" autoComplete="new-password"
          value={form.password} onChange={onChange} error={errors.password} />
        <FormField id="confirm" name="confirm" type="password" label="Confirm password" autoComplete="new-password"
          value={form.confirm} onChange={onChange} error={errors.confirm} />
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-md bg-teal-700 px-4 py-2 font-semibold text-white hover:bg-teal-800 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2"
        >
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>

      <p className="mt-4 text-sm">
        Already registered? <Link to="/login" className="font-semibold text-teal-800 underline">Log in</Link>
      </p>
    </main>
  );
}
