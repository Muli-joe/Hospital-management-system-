import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { createDepartment, getAdminDepartments, updateDepartment } from '../../api/mockData';
import { asList, formatKES } from '../../utils/domain';

function DepartmentForm({ department, onSubmit, onCancel, isSubmitting }) {
  const [formData, setFormData] = useState({
    name: department?.name || '',
    description: department?.description || '',
    serviceFee: department?.serviceFee || '',
    icon: department?.icon || '🏥',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      ...formData,
      serviceFee: Number(formData.serviceFee),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border-2 border-blue-200 bg-blue-50 p-4">
      <div>
        <label htmlFor="name" className="block text-sm font-medium text-gray-700">
          Department name
        </label>
        <input
          id="name"
          name="name"
          type="text"
          value={formData.name}
          onChange={handleChange}
          required
          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          placeholder="e.g. Cardiology"
        />
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-medium text-gray-700">
          Description
        </label>
        <textarea
          id="description"
          name="description"
          rows={2}
          value={formData.description}
          onChange={handleChange}
          required
          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          placeholder="Brief description of the department"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="serviceFee" className="block text-sm font-medium text-gray-700">
            Service fee (KES)
          </label>
          <input
            id="serviceFee"
            name="serviceFee"
            type="number"
            min="0"
            value={formData.serviceFee}
            onChange={handleChange}
            required
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            placeholder="1000"
          />
        </div>
        <div>
          <label htmlFor="icon" className="block text-sm font-medium text-gray-700">
            Icon (emoji)
          </label>
          <input
            id="icon"
            name="icon"
            type="text"
            value={formData.icon}
            onChange={handleChange}
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            placeholder="🏥"
          />
        </div>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="flex-1 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex-1 rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {isSubmitting ? 'Saving…' : department ? 'Update' : 'Create'}
        </button>
      </div>
    </form>
  );
}

export default function AdminDepartmentsPage() {
  const { user } = useAuth();

  const [departments, setDepartments] = useState([]);
  const [notice, setNotice] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadDepartments = useCallback(async () => {
    setIsLoading(true);
    setError('');
    setNotice(null);
    try {
      const { data, notice: fallbackNotice } = await getAdminDepartments();
      setDepartments(asList(data, 'departments'));
      setNotice(fallbackNotice);
    } catch (err) {
      setError(err?.message || 'Could not load departments.');
      setDepartments([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  const handleCreate = async (payload) => {
    setIsSubmitting(true);
    try {
      const { data } = await createDepartment(payload);
      setDepartments((prev) => [...prev, data.department]);
      setShowForm(false);
    } catch (err) {
      setError(err?.message || 'Could not create department.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async (payload) => {
    setIsSubmitting(true);
    try {
      const { data } = await updateDepartment(editingId, payload);
      setDepartments((prev) => prev.map((d) => (d.id === editingId ? data.department : d)));
      setEditingId(null);
    } catch (err) {
      setError(err?.message || 'Could not update department.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingId(null);
  };

  const handleEdit = (department) => {
    setEditingId(department.id);
    setShowForm(false);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Manage departments</h1>
            <p className="mt-1 text-sm text-gray-600">
              Create and manage hospital departments and their service fees.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={loadDepartments}
              disabled={isLoading}
              className="inline-flex items-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-60"
            >
              {isLoading ? 'Refreshing…' : 'Refresh'}
            </button>
            {!showForm && !editingId && (
              <button
                type="button"
                onClick={() => setShowForm(true)}
                className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
              >
                + Add department
              </button>
            )}
          </div>
        </div>

        {/* Demo / fallback notice */}
        {notice && (
          <div className="mt-5 rounded-md border border-purple-200 bg-purple-50 p-3 text-sm text-purple-800">
            {notice}
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-medium text-red-900">{error}</p>
            <button
              type="button"
              onClick={loadDepartments}
              className="mt-3 rounded-md border border-red-300 bg-white px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-100"
            >
              Try again
            </button>
          </div>
        )}

        {/* Create form */}
        {showForm && (
          <div className="mt-6">
            <DepartmentForm
              onSubmit={handleCreate}
              onCancel={handleCancel}
              isSubmitting={isSubmitting}
            />
          </div>
        )}

        {/* Loading */}
        {isLoading && (
          <div className="mt-6 space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="animate-pulse rounded-lg border border-gray-200 bg-white p-4">
                <div className="h-16 rounded bg-gray-100" />
              </div>
            ))}
          </div>
        )}

        {/* Empty */}
        {!isLoading && !error && departments.length === 0 && !showForm && (
          <div className="mt-6 rounded-lg border border-dashed border-gray-300 bg-white p-10 text-center">
            <h3 className="text-base font-semibold text-gray-900">No departments yet</h3>
            <p className="mt-1 text-sm text-gray-600">
              Create your first department to get started.
            </p>
          </div>
        )}

        {/* List */}
        {!isLoading && !error && departments.length > 0 && (
          <ul className="mt-6 space-y-3">
            {departments.map((department) => (
              <li key={department.id}>
                {editingId === department.id ? (
                  <DepartmentForm
                    department={department}
                    onSubmit={handleUpdate}
                    onCancel={handleCancel}
                    isSubmitting={isSubmitting}
                  />
                ) : (
                  <div className="rounded-lg border border-gray-200 bg-white p-4 transition-shadow hover:shadow-sm">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-2xl">{department.icon || '🏥'}</span>
                          <h3 className="truncate text-sm font-semibold text-gray-900">
                            {department.name}
                          </h3>
                        </div>
                        <p className="mt-1 text-sm text-gray-600">{department.description}</p>
                        <p className="mt-1 text-sm font-medium text-blue-600">
                          {formatKES(department.serviceFee)} · {department.doctors?.length || 0} doctor
                          {department.doctors?.length === 1 ? '' : 's'}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleEdit(department)}
                        className="flex-shrink-0 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                      >
                        Edit
                      </button>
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