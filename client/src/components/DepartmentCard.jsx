import { Link } from 'react-router-dom';

/**
 * DepartmentCard component
 * @param {Object} props
 * @param {Object} props.department - Department data
 * @param {string} props.department.id - Department ID
 * @param {string} props.department.name - Department name (e.g., "Cardiology")
 * @param {string} props.department.description - Brief description
 * @param {number} props.department.serviceFee - Consultation fee in local currency
 * @param {Array} props.department.doctors - Available doctors [{ id, name, specialization }]
 * @param {string} props.department.icon - Optional icon URL or emoji
 */
export default function DepartmentCard({ department }) {
  const { id, name, description, serviceFee, doctors = [], icon } = department;

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="group relative overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-all hover:border-blue-300 hover:shadow-md">
      {/* Header with Icon */}
      <div className="flex items-start gap-3 border-b border-gray-100 bg-gradient-to-r from-blue-50 to-white p-4">
        {icon ? (
          <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-lg bg-blue-100 text-2xl">
            {icon}
          </div>
        ) : (
          <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-lg bg-blue-100">
            <svg className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          </div>
        )}
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-900">{name}</h3>
          <p className="mt-1 text-sm text-gray-600 line-clamp-2">{description}</p>
        </div>
      </div>

      {/* Service Fee */}
      <div className="border-b border-gray-100 bg-gray-50 px-4 py-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-700">Consultation Fee</span>
          <span className="text-lg font-bold text-blue-600">{formatCurrency(serviceFee)}</span>
        </div>
      </div>

      {/* Available Doctors */}
      <div className="p-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-medium text-gray-700">Available Doctors</span>
          <span className="text-xs text-gray-500">{doctors.length} doctor{doctors.length !== 1 ? 's' : ''}</span>
        </div>

        {doctors.length > 0 ? (
          <div className="space-y-2">
            {doctors.slice(0, 3).map((doctor) => (
              <div key={doctor.id} className="flex items-center gap-2 rounded-md bg-gray-50 px-2 py-1.5">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 text-xs font-medium text-blue-700">
                  {doctor.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="truncate text-sm font-medium text-gray-900">{doctor.name}</p>
                  {doctor.specialization && (
                    <p className="truncate text-xs text-gray-500">{doctor.specialization}</p>
                  )}
                </div>
              </div>
            ))}
            {doctors.length > 3 && (
              <p className="text-center text-xs text-gray-500">
                +{doctors.length - 3} more doctor{doctors.length - 3 !== 1 ? 's' : ''}
              </p>
            )}
          </div>
        ) : (
          <p className="text-center text-sm text-gray-500 py-2">No doctors currently available</p>
        )}
      </div>

      {/* Action Button */}
      <div className="border-t border-gray-100 bg-white px-4 py-3">
        <Link
          to={`/consultations/new?department=${id}`}
          className="flex w-full items-center justify-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        >
          Start Consultation
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
          </svg>
        </Link>
      </div>
    </div>
  );
}