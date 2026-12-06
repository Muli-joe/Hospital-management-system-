import { useCallback, useEffect, useState } from 'react';
import { createDepartment, deleteDepartment, getAdminDepartments, updateDepartment } from '../../api/admin';
import { formatKES } from '../../utils/domain';

function validate(values) {
  const errors = {};
  const name = values.name.trim();
  if (!name) errors.name = 'Enter the department name.';
  else if (name.length < 2) errors.name = 'The name must be at least 2 characters.';
  else if (name.length > 100) errors.name = 'Keep the name under 100 characters.';

  const fee = values.fee.trim();
  if (fee === '') errors.fee = 'Enter the consultation fee.';
  else if (!Number.isFinite(Number(fee)) || Number(fee) < 0) errors.fee = 'The fee must be a number, 0 or more.';
  else if (Number(fee) > 99999999.99) errors.fee = 'That fee is too large.';

  if (values.description.length > 500) errors.description = 'Keep the description under 500 characters.';
  return errors;
}

function toPayload(values) {
  const description = values.description.trim();
  return {
    name: values.name.trim(),
    fee: Number(values.fee),
    ...(description ? { description } : {}),
  };
}

function DepartmentForm({ department, onSubmit, onCancel, isSubmitting }) {
  const [values, setValues] = useState({
    name: department?.name ?? '',
    description: department?.description ?? '',
    fee: department ? String(department.fee) : '',
  });
  const [errors, setErrors] = useState({});
  const key = department ? `d${department.id}` : 'new';

  const setField = (field) => (e) => {
    setValues((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length === 0) onSubmit(toPayload(values));
  };

  const inputClass = (field) =>
    `mt-1 block w-full rounded-md border px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-1 ${
      errors[field] ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500'
    }`;

  const errorText = (field) =>
    errors[field] ? (
      <p id={`${key}-${field}-error`} role="alert" className="mt-1 text-sm text-red-700">
        {errors[field]}
      </p>
    ) : null;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 rounded-lg border-2 border-blue-200 bg-blue-50 p-4">
      <div>
        <label htmlFor={`${key}-name`} className="block text-sm font-medium text-gray-800">
          Department name
        </label>
        <input
          id={`${key}-name`}
          type="text"
          autoFocus
          value={values.name}
          onChange={setField('name')}
          placeholder="e.g. Cardiology"
          aria-invalid={errors.name ? 'true' : 'false'}
          aria-describedby={errors.name ? `${key}-name-error` : undefined}
          className={inputClass('name')}
        />
        {errorText('name')}
      </div>

      <div>
        <label htmlFor={`${key}-description`} className="block text-sm font-medium text-gray-800">
          Description (optional)
        </label>
        <textarea
          id={`${key}-description`}
          rows={2}
          value={values.description}
          onChange={setField('description')}
          placeholder="Brief description of the department"
          aria-invalid={errors.description ? 'true' : 'false'}
          aria-describedby={errors.description ? `${key}-description-error` : undefined}
          className={inputClass('description')}
        />
        {errorText('description')}
      </div>

      <div className="max-w-xs">
        <label htmlFor={`${key}-fee`} className="block text-sm font-medium text-gray-800">
          Consultation fee (KES)
        </label>
        <input
          id={`${key}-fee`}
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          value={values.fee}
          onChange={setField('fee')}
          placeholder="500"
          aria-invalid={errors.fee ? 'true' : 'false'}
          aria-describedby={errors.fee ? `${key}-fee-error` : undefined}
          className={inputClass('fee')}
        />
        {errorText('fee')}
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="flex-1 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex-1 rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50"
        >
          {isSubmitting ? 'Saving...' : department ? 'Save changes' : 'Create department'}
        </button>
      </div>
    </form>
  );
}

const byName = (a, b) => a.name.localeCompare(b.name);

export default function AdminDepartmentsPage() {
  const [departments, setDepartments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError('');
    setActionError('');
    try {
      const { data } = await getAdminDepartments();
      setDepartments(data);
    } catch (err) {
      setError(err?.message || 'Could not load departments.');
      setDepartments([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (payload) => {
    setBusy(true);
    setActionError('');
    try {
      const { data } = await createDepartment(payload);
      setDepartments((prev) => [...prev, data].sort(byName));
      setShowForm(false);
    } catch (err) {
      setActionError(err?.message || 'Could not create the department.');
    } finally {
      setBusy(false);
    }
  };

  const handleUpdate = async (payload) => {
    setBusy(true);
    setActionError('');
    try {
      const { data } = await updateDepartment(editingId, payload);
      setDepartments((prev) => prev.map((d) => (d.id === editingId ? data : d)).sort(byName));
      setEditingId(null);
    } catch (err) {
      setActionError(err?.message || 'Could not update the department.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id) => {
    setBusy(true);
    setActionError('');
    try {
      await deleteDepartment(id);
      setDepartments((prev) => prev.filter((d) => d.id !== id));
    } catch (err) {
      // For example: the department still has doctors or consultations.
      setActionError(err?.message || 'Could not delete the department.');
    } finally {
      setBusy(false);
      setConfirmDeleteId(null);
    }
  };

  const closeForms = () => {
    setShowForm(false);
    setEditingId(null);
    setActionError('');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Manage departments</h1>
            <p className="mt-1 text-sm text-gray-700">Create departments and set the consultation fee patients pay.</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={load}
              disabled={isLoading}
              className="inline-flex items-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-800 transition-colors hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
            >
              {isLoading ? 'Refreshing...' : 'Refresh'}
            </button>
            {!showForm && editingId === null && (
              <button
                type="button"
                onClick={() => {
                  setShowForm(true);
                  setActionError('');
                }}
                className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                + Add department
              </button>
            )}
          </div>
        </div>

        {actionError && (
          <div role="alert" className="mt-5 flex items-start justify-between gap-3 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-900">
            <span>{actionError}</span>
            <button type="button" onClick={() => setActionError('')} className="font-medium underline">
              Dismiss
            </button>
          </div>
        )}

        {showForm && (
          <div className="mt-6">
            <DepartmentForm onSubmit={handleCreate} onCancel={closeForms} isSubmitting={busy} />
          </div>
        )}

        {isLoading && (
          <div className="mt-6 space-y-3" role="status" aria-label="Loading departments">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="animate-pulse rounded-lg border border-gray-200 bg-white p-4">
                <div className="h-14 rounded bg-gray-100" />
              </div>
            ))}
          </div>
        )}

        {!isLoading && error && (
          <div role="alert" className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-medium text-red-900">{error}</p>
            <button
              type="button"
              onClick={load}
              className="mt-3 rounded-md border border-red-300 bg-white px-3 py-1.5 text-sm font-medium text-red-800 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              Try again
            </button>
          </div>
        )}

        {!isLoading && !error && departments.length === 0 && !showForm && (
          <div className="mt-6 rounded-lg border border-dashed border-gray-300 bg-white p-10 text-center">
            <h3 className="text-base font-semibold text-gray-900">No departments yet</h3>
            <p className="mt-1 text-sm text-gray-700">Create the first department to get started.</p>
          </div>
        )}

        {!isLoading && !error && departments.length > 0 && (
          <ul className="mt-6 space-y-3">
            {departments.map((department) => (
              <li key={department.id}>
                {editingId === department.id ? (
                  <DepartmentForm department={department} onSubmit={handleUpdate} onCancel={closeForms} isSubmitting={busy} />
                ) : (
                  <div className="rounded-lg border border-gray-200 bg-white p-4 transition-shadow hover:shadow-sm">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-sm font-semibold text-gray-900">{department.name}</h3>
                        {department.description && <p className="mt-1 text-sm text-gray-800">{department.description}</p>}
                        <p className="mt-1 text-sm font-medium text-blue-800">{formatKES(department.fee)} per consultation</p>
                      </div>

                      <div className="flex flex-shrink-0 flex-wrap gap-2">
                        {confirmDeleteId === department.id ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleDelete(department.id)}
                              disabled={busy}
                              className="rounded-md bg-red-700 px-3 py-2 text-sm font-semibold text-white hover:bg-red-800 focus:outline-none focus:ring-2 focus:ring-red-600 focus:ring-offset-2 disabled:opacity-60"
                            >
                              {busy ? 'Deleting...' : 'Confirm delete'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              disabled={busy}
                              className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(department.id);
                                setShowForm(false);
                                setActionError('');
                              }}
                              className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(department.id)}
                              className="rounded-md border border-red-300 bg-white px-3 py-2 text-sm font-medium text-red-800 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500"
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
