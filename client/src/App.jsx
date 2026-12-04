import { Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import PatientDashboard from './pages/PatientDashboard.jsx';
import ConsultationChatPage from './pages/ConsultationChatPage.jsx';
import PrescriptionViewPage from './pages/PrescriptionViewPage.jsx';
import VerifyPrescriptionPage from './pages/VerifyPrescriptionPage.jsx';
import DoctorQueuePage from './pages/doctor/DoctorQueuePage.jsx';
import IssuePrescriptionPage from './pages/doctor/IssuePrescriptionPage.jsx';
import AdminDoctorsPage from './pages/admin/AdminDoctorsPage.jsx';
import AdminDepartmentsPage from './pages/admin/AdminDepartmentsPage.jsx';
import AdminPaymentsPage from './pages/admin/AdminPaymentsPage.jsx';

export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/prescriptions/verify/:code?" element={<VerifyPrescriptionPage />} />

        <Route path="/dashboard" element={<ProtectedRoute roles={['PATIENT']}><PatientDashboard /></ProtectedRoute>} />
        <Route path="/consultations/:id" element={<ProtectedRoute roles={['PATIENT', 'DOCTOR']}><ConsultationChatPage /></ProtectedRoute>} />
        <Route path="/prescriptions/:id" element={<ProtectedRoute roles={['PATIENT', 'DOCTOR']}><PrescriptionViewPage /></ProtectedRoute>} />

        <Route path="/doctor/queue" element={<ProtectedRoute roles={['DOCTOR']}><DoctorQueuePage /></ProtectedRoute>} />
        <Route path="/doctor/consultations/:id/prescribe" element={<ProtectedRoute roles={['DOCTOR']}><IssuePrescriptionPage /></ProtectedRoute>} />

        <Route path="/admin/doctors" element={<ProtectedRoute roles={['ADMIN']}><AdminDoctorsPage /></ProtectedRoute>} />
        <Route path="/admin/departments" element={<ProtectedRoute roles={['ADMIN']}><AdminDepartmentsPage /></ProtectedRoute>} />
        <Route path="/admin/payments" element={<ProtectedRoute roles={['ADMIN']}><AdminPaymentsPage /></ProtectedRoute>} />
      </Routes>
    </>
  );
}
