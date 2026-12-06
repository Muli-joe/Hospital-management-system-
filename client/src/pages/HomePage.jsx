import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import DepartmentCard from '../components/DepartmentCard';
import { useAuth } from '../context/AuthContext';
import { getDepartments } from '../api/departments';
import { asList } from '../utils/domain';

const AI_PROMPTS = [
  'Which department handles a persistent cough?',
  'Help me organise my symptoms before the chat',
  'What should I prepare before my consultation?',
];

function DepartmentSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex gap-3">
        <div className="h-12 w-12 rounded-xl bg-slate-100" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-2/3 rounded bg-slate-200" />
          <div className="h-3 w-full rounded bg-slate-100" />
          <div className="h-3 w-4/5 rounded bg-slate-100" />
        </div>
      </div>
      <div className="mt-5 h-10 rounded-xl bg-slate-100" />
      <div className="mt-3 h-10 rounded-xl bg-slate-100" />
    </div>
  );
}

export default function HomePage() {
  const { user, isAuthenticated } = useAuth();

  const [departments, setDepartments] = useState([]);
  const [notice, setNotice] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  const loadDepartments = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const { data, notice: fallbackNotice } = await getDepartments();
      setDepartments(asList(data, 'departments'));
      setNotice(fallbackNotice);
    } catch (err) {
      setError(err?.message || 'We could not load hospital departments. Please try again.');
      setDepartments([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  const filteredDepartments = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return departments;

    return departments.filter((dept) => {
      const haystack = [
        dept.name,
        dept.description,
        ...(dept.services || []),
        ...(dept.doctors || []).map((d) => `${d.name} ${d.specialization || ''}`),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(term);
    });
  }, [departments, query]);

  const openAiHelper = (prompt) => {
    window.dispatchEvent(new CustomEvent('ai-helper:toggle', { detail: { prompt } }));
  };

  const totalDoctors = departments.reduce((sum, d) => sum + (d.doctors?.length || 0), 0);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Hero */}
      <section className="border-b border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="mx-auto max-w-3xl text-center">
            {/* Clinical badge */}
            <div className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3.5 py-1.5 text-sm font-medium text-teal-800">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              <span>{isAuthenticated && user ? `Welcome back, ${user.name.split(' ')[0]}` : 'Mji Bora Memorial Hospital'}</span>
            </div>

            {/* Main heading */}
            <h1 className="mt-6 text-4xl font-bold leading-tight tracking-tight text-blue-900 sm:text-5xl">
              Hospital care, extended online.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
              Browse departments, chat with an assigned doctor about your symptoms, pay the service fee,
              and receive verified prescriptions. If your case needs hands-on examination, your doctor will
              recommend a physical hospital visit.
            </p>

            {/* CTAs */}
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-medium text-white shadow-sm transition-colors hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2"
                >
                  Go to my dashboard
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-medium text-white shadow-sm transition-colors hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2"
                  >
                    Get started
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                    </svg>
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-300 focus:ring-offset-2"
                  >
                    Sign in
                  </Link>
                </>
              )}
            </div>

            {/* Search */}
            <div className="mx-auto mt-10 max-w-xl">
              <label htmlFor="department-search" className="sr-only">
                Search departments or services
              </label>
              <div className="relative">
                <svg
                  className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z" />
                </svg>
                <input
                  id="department-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search a department, service or symptom (e.g. rash, fever)"
                  className="w-full rounded-xl border border-slate-300 bg-white py-3.5 pl-11 pr-4 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 transition-colors focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                />
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-xs text-slate-500">
                <span className="font-medium text-slate-700">{departments.length}</span>
                <span>departments</span>
                <span aria-hidden="true" className="text-slate-300">•</span>
                {totalDoctors > 0 && (
                  <>
                    <span className="font-medium text-slate-700">{totalDoctors}</span>
                <span>doctors available</span>
                <span aria-hidden="true" className="text-slate-300">•</span>
                  </>
                )}
                <Link to="/prescriptions/verify" className="font-medium text-teal-700 hover:text-teal-800 hover:underline">
                  Verify a prescription
                </Link>
              </div>
            </div>

            {/* Quick-access strip */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              <Link
                to="/prescriptions/verify"
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                <svg className="h-3.5 w-3.5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                Prescription verification
              </Link>
              <button
                type="button"
                onClick={() => openAiHelper()}
                className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1.5 text-xs font-medium text-teal-800 transition-colors hover:bg-teal-100"
              >
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
                </svg>
                Service Navigator
              </button>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Emergency red-flag guidance */}
        <div className="mb-8 rounded-2xl border border-rose-300 bg-rose-50 p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-rose-100">
              <svg className="h-5 w-5 text-rose-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div className="flex-1">
              <h2 className="text-sm font-semibold text-rose-900">Emergency? Do not wait for an online reply.</h2>
              <p className="mt-1 text-sm text-rose-800">
                Chest pain, difficulty breathing, severe bleeding, sudden weakness or slurred speech,
                confusion, or thoughts of self-harm need immediate attention. Call your local emergency
                number (e.g. 999 / 112) or go straight to the nearest emergency department.
              </p>
            </div>
          </div>
        </div>

        {/* Fallback / demo notice */}
        {notice && (
          <div className="mb-6 flex items-start gap-2 rounded-xl border border-teal-200 bg-teal-50 p-3 text-sm text-teal-800">
            <svg className="mt-0.5 h-4 w-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{notice}</span>
          </div>
        )}

        {/* AI Service Navigator */}
        <section className="mb-10 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-xl">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-100">
                  <svg className="h-4.5 w-4.5 text-teal-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
                  </svg>
                </span>
                <h2 className="text-base font-semibold text-blue-900">Not sure where to start?</h2>
              </div>
              <p className="mt-3 text-sm text-slate-600">
                The assistant helps you find the right department and organise your symptom notes for the
                doctor. It does <strong className="text-slate-900">not</strong> diagnose conditions or prescribe medication — only a
                licensed doctor can do that.
              </p>

              {/* Non-diagnostic disclaimer */}
              <div className="mt-3 rounded-xl border border-slate-200 bg-slate-100 p-3 text-xs text-slate-700">
                <strong className="text-slate-900">Service navigation only.</strong> This tool helps you find the
                right hospital department. It is not a substitute for professional medical advice, diagnosis, or treatment.
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {AI_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => openAiHelper(prompt)}
                    className="rounded-full bg-teal-50 px-3.5 py-1.5 text-sm font-medium text-teal-800 transition-colors hover:bg-teal-100"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => openAiHelper()}
              className="inline-flex flex-shrink-0 items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2"
            >
              Open Service Navigator
            </button>
          </div>
        </section>

        {/* Departments */}
        <section aria-labelledby="departments-heading">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 id="departments-heading" className="text-xl font-bold text-blue-900">
                Departments & services
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Service fees are payable per consultation before the doctor reviews your case.
              </p>
            </div>
            {!isLoading && !error && (
              <p className="text-sm text-slate-500">
                Showing <span className="font-medium text-slate-700">{filteredDepartments.length}</span> of{' '}
                <span className="font-medium text-slate-700">{departments.length}</span>
              </p>
            )}
          </div>

          {/* Loading */}
          {isLoading && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <DepartmentSkeleton key={i} />
              ))}
            </div>
          )}

          {/* Error */}
          {!isLoading && error && (
            <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-100">
                <svg className="h-6 w-6 text-rose-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900">Could not load departments</h3>
              <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">{error}</p>
              <button
                type="button"
                onClick={loadDepartments}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-700"
              >
                Try again
              </button>
            </div>
          )}

          {/* Empty: no departments at all */}
          {!isLoading && !error && departments.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center shadow-sm">
              <h3 className="text-base font-semibold text-slate-900">No departments published yet</h3>
              <p className="mt-1 text-sm text-slate-600">
                Once the hospital administrator adds departments, they will appear here.
              </p>
            </div>
          )}

          {/* Empty: search with no matches */}
          {!isLoading && !error && departments.length > 0 && filteredDepartments.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center shadow-sm">
              <h3 className="text-base font-semibold text-slate-900">
                No matches for “{query.trim()}”
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Try a different symptom or service, or ask the Service Navigator to point you to a department.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  Clear search
                </button>
                <button
                  type="button"
                  onClick={() => openAiHelper(`Which department handles "${query.trim()}"?`)}
                  className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-700"
                >
                  Ask the Service Navigator
                </button>
              </div>
            </div>
          )}

          {/* Results */}
          {!isLoading && !error && filteredDepartments.length > 0 && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredDepartments.map((department) => (
                <DepartmentCard key={department.id} department={department} />
              ))}
            </div>
          )}
        </section>

        {/* How it works */}
        <section className="mt-12 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-xl font-bold text-blue-900">How an online consultation works</h2>
          <p className="mt-1 text-sm text-slate-600">Four simple steps from symptom to prescription.</p>
          <ol className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { step: '1', title: 'Pick a department', body: 'Choose the service that matches your symptoms.' },
              { step: '2', title: 'Pay the service fee', body: 'Secure checkout, with retry if payment fails.' },
              { step: '3', title: 'Chat with your doctor', body: 'Share symptoms; a call may be enabled if needed.' },
              { step: '4', title: 'Get your prescription', body: 'Verified, printable statement — or a physical visit recommendation.' },
            ].map((item) => (
              <li key={item.step} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-600 text-sm font-bold text-white">
                  {item.step}
                </span>
                <h3 className="mt-3 text-sm font-semibold text-blue-900">{item.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{item.body}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>
    </div>
  );
}