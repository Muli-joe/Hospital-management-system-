import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

// Layout
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import AiHelperDrawer from './components/AiHelperDrawer';

// Public pages
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import VerifyPrescriptionPage from './pages/VerifyPrescriptionPage';

// Patient pages
import PatientDashboard from './pages/PatientDashboard';
import ConsultationChatPage from './pages/ConsultationChatPage';
import PrescriptionViewPage from './pages/PrescriptionViewPage';

// Doctor pages
import DoctorQueuePage from './pages/doctor/DoctorQueuePage';
import IssuePrescriptionPage from './pages/doctor/IssuePrescriptionPage';

// Admin pages
import AdminDoctorsPage from './pages/admin/AdminDoctorsPage';
import AdminDepartmentsPage from './pages/admin/AdminDepartmentsPage';
import AdminPaymentsPage from './pages/admin/AdminPaymentsPage';

/**
 * Routes that should NOT show the Navbar (full-bleed auth pages + print-optimized prescription view).
 */
const NO_NAVBAR_ROUTES = ['/login', '/register'];

function Layout() {
  const location = useLocation();
  const hideNavbar = NO_NAVBAR_ROUTES.some((route) => location.pathname.startsWith(route));

  return (
    <>
      {!hideNavbar && <Navbar />}
      <AiHelperDrawer />
      <Routes>
        {/* ------------------------------- Public routes ------------------------------ */}
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Public prescription verification — shareable links, no login required */}
        <Route path="/prescriptions/verify" element={<VerifyPrescriptionPage />} />
        <Route path="/prescriptions/verify/:code" element={<VerifyPrescriptionPage />} />

        {/* ----------------------------- Patient routes ----------------------------- */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute allowedRoles="PATIENT">
              <PatientDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/consultations/new"
          element={
            <ProtectedRoute allowedRoles="PATIENT">
              <ConsultationChatPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/consultations/:id"
          element={
            <ProtectedRoute allowedRoles={['PATIENT', 'DOCTOR']}>
              <ConsultationChatPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/prescriptions/:id"
          element={
            <ProtectedRoute allowedRoles={['PATIENT', 'DOCTOR', 'ADMIN']}>
              <PrescriptionViewPage />
            </ProtectedRoute>
          }
        />

        {/* ----------------------------- Doctor routes ------------------------------ */}
        <Route
          path="/doctor/queue"
          element={
            <ProtectedRoute allowedRoles="DOCTOR">
              <DoctorQueuePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor/prescriptions"
          element={
            <ProtectedRoute allowedRoles="DOCTOR">
              <IssuePrescriptionPage />
            </ProtectedRoute>
          }
        />

        {/* ------------------------------ Admin routes ------------------------------ */}
        <Route
          path="/admin/doctors"
          element={
            <ProtectedRoute allowedRoles="ADMIN">
              <AdminDoctorsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/departments"
          element={
            <ProtectedRoute allowedRoles="ADMIN">
              <AdminDepartmentsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/payments"
          element={
            <ProtectedRoute allowedRoles="ADMIN">
              <AdminPaymentsPage />
            </ProtectedRoute>
          }
        />

        {/* --------------------------------- Fallback --------------------------------- */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default function App() {
  return <Layout />;
}