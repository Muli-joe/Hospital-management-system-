import axiosClient from './axiosClient';

export const MOCK_MODE = import.meta.env.VITE_MOCK_MODE === 'true';

export const mockDelay = (ms = 400) => new Promise((resolve) => setTimeout(resolve, ms));

/* ---------------------------------- Fixtures --------------------------------- */

export const mockDepartments = [
  {
    id: 'dep-1',
    name: 'General Outpatient',
    description: 'First-line assessment for fever, infections, fatigue and general illness.',
    serviceFee: 800,
    icon: '🩺',
    services: ['Fever', 'Malaria test', 'Infections', 'General checkup'],
    doctors: [
      { id: 'doc-1', name: 'Dr. Amina Yusuf', specialization: 'General Practitioner' },
      { id: 'doc-2', name: 'Dr. Peter Kimani', specialization: 'Family Medicine' },
    ],
  },
  {
    id: 'dep-2',
    name: 'Pediatrics',
    description: 'Care for infants, children and adolescents, including growth and vaccination advice.',
    serviceFee: 1200,
    icon: '🧒',
    services: ['Child fever', 'Vaccination', 'Growth check', 'Diarrhoea'],
    doctors: [{ id: 'doc-3', name: 'Dr. Grace Wanjiru', specialization: 'Pediatrician' }],
  },
  {
    id: 'dep-3',
    name: 'Dermatology',
    description: 'Skin, hair and nail concerns including rashes, acne and allergic reactions.',
    serviceFee: 1500,
    icon: '🧴',
    services: ['Rash', 'Acne', 'Eczema', 'Allergy'],
    doctors: [{ id: 'doc-4', name: 'Dr. Samuel Otieno', specialization: 'Dermatologist' }],
  },
  {
    id: 'dep-4',
    name: 'Cardiology',
    description: 'Blood pressure, palpitations and heart-health follow-up with specialist review.',
    serviceFee: 2500,
    icon: '❤️',
    services: ['Blood pressure', 'Palpitations', 'Chest discomfort', 'ECG review'],
    doctors: [{ id: 'doc-5', name: 'Dr. Fatuma Hassan', specialization: 'Cardiologist' }],
  },
  {
    id: 'dep-5',
    name: 'Mental Health',
    description: 'Confidential counselling and psychiatric review for stress, anxiety and low mood.',
    serviceFee: 1800,
    icon: '🧠',
    services: ['Anxiety', 'Depression', 'Stress', 'Counselling'],
    doctors: [],
  },
  {
    id: 'dep-6',
    name: 'Maternal & Antenatal',
    description: 'Antenatal guidance, postnatal follow-up and maternal wellbeing checks.',
    serviceFee: 1400,
    icon: '🤰',
    services: ['Antenatal', 'Pregnancy check', 'Postnatal care'],
    doctors: [{ id: 'doc-6', name: 'Dr. Alice Njeri', specialization: 'Obstetrics & Gynaecology' }],
  },
];

export const mockConsultations = [
  {
    id: 'con-1001',
    status: 'PHYSICAL_VISIT_RECOMMENDED',
    paymentStatus: 'PAID',
    patientId: '1',
    doctorId: 'doc-5',
    doctorName: 'Dr. Fatuma Hassan',
    departmentName: 'Cardiology',
    serviceFee: 2500,
    virtualCallLink: null,
    createdAt: '2026-12-03T08:20:00.000Z',
    updatedAt: '2026-12-04T14:05:00.000Z',
    prescriptionId: 'rx-5001',
  },
  {
    id: 'con-1002',
    status: 'IN_REVIEW',
    paymentStatus: 'PAID',
    patientId: '1',
    doctorId: 'doc-1',
    doctorName: 'Dr. Amina Yusuf',
    departmentName: 'General Outpatient',
    serviceFee: 800,
    virtualCallLink: 'https://meet.example.com/online-hospital/con-1002',
    createdAt: '2026-12-04T10:00:00.000Z',
    updatedAt: '2026-12-05T07:45:00.000Z',
    prescriptionId: null,
  },
  {
    id: 'con-1003',
    status: 'OPEN',
    paymentStatus: 'PENDING',
    patientId: '1',
    doctorId: 'doc-4',
    doctorName: 'Dr. Samuel Otieno',
    departmentName: 'Dermatology',
    serviceFee: 1500,
    virtualCallLink: null,
    createdAt: '2026-12-05T06:30:00.000Z',
    updatedAt: '2026-12-05T06:30:00.000Z',
    prescriptionId: null,
  },
  {
    id: 'con-1004',
    status: 'CLOSED',
    paymentStatus: 'FAILED',
    patientId: '1',
    doctorId: 'doc-3',
    doctorName: 'Dr. Grace Wanjiru',
    departmentName: 'Pediatrics',
    serviceFee: 1200,
    virtualCallLink: null,
    createdAt: '2026-11-28T09:10:00.000Z',
    updatedAt: '2026-11-29T11:00:00.000Z',
    prescriptionId: null,
  },
];

export const mockPrescriptions = [
  {
    id: 'rx-5001',
    verificationCode: 'HOSP-7K4M2Q',
    issuedDate: '2026-12-04T14:10:00.000Z',
    patientName: 'John Doe',
    doctorName: 'Dr. Fatuma Hassan',
    department: 'Cardiology',
    hospitalName: 'Mji Bora Memorial Hospital',
    status: 'VERIFIED',
    hospitalStampUrl: '',
    notes: 'Return for physical review in 7 days with your blood pressure log.',
    medications: [
      { name: 'Amlodipine 5mg', dosage: '1 tablet daily', instructions: 'Take in the morning after food.' },
      { name: 'Aspirin 75mg', dosage: '1 tablet daily', instructions: 'Take at night. Report any unusual bleeding.' },
    ],
  },
  {
    id: 'rx-5002',
    verificationCode: 'HOSP-3B9XRT',
    issuedDate: '2026-11-20T12:00:00.000Z',
    patientName: 'John Doe',
    doctorName: 'Dr. Amina Yusuf',
    department: 'General Outpatient',
    hospitalName: 'Mji Bora Memorial Hospital',
    status: 'VERIFIED',
    hospitalStampUrl: '',
    notes: '',
    medications: [
      { name: 'Amoxicillin 500mg', dosage: '1 capsule, 3x daily', instructions: 'Complete the full 5-day course.' },
    ],
  },
];

/* --------------------------------- Data access -------------------------------- */

/**
 * Runs an API request and falls back to fixtures ONLY when the endpoint looks
 * unavailable (network error / 404 / 5xx) or when VITE_MOCK_MODE=true.
 * Real 401/403/400/422 errors are re-thrown so the UI can show them honestly.
 *
 * @param {() => Promise} request - e.g. () => axiosClient.get('/departments')
 * @param {*} fallback - fixture value (or a function returning one)
 * @returns {Promise<{ data: *, source: 'api'|'mock', notice: string|null }>}
 */
export async function fetchWithFallback(request, fallback) {
  if (MOCK_MODE) {
    await mockDelay();
    return {
      data: typeof fallback === 'function' ? fallback() : fallback,
      source: 'mock',
      notice: 'Demo mode is on — showing sample data.',
    };
  }

  try {
    const response = await request();
    return { data: response.data, source: 'api', notice: null };
  } catch (error) {
    const status = error?.status;
    const endpointUnavailable = !status || status === 404 || status >= 500;

    if (endpointUnavailable) {
      await mockDelay();
      return {
        data: typeof fallback === 'function' ? fallback() : fallback,
        source: 'mock',
        notice:
          'Live endpoint unavailable — showing sample data so you can review the UI. Connect the backend to see real records.',
      };
    }

    throw error;
  }
}

export const getDepartments = () =>
  fetchWithFallback(() => axiosClient.get('/departments'), mockDepartments);

export const getMyConsultations = () =>
  fetchWithFallback(() => axiosClient.get('/consultations/me'), mockConsultations);

export const getMyPrescriptions = () =>
  fetchWithFallback(() => axiosClient.get('/prescriptions/me'), mockPrescriptions);
/* ---------------------------- Consultation fixtures --------------------------- */

export const mockConsultationMessages = {
  'con-1001': [
    {
      id: 'msg-1',
      senderId: '1',
      senderName: 'John Doe',
      senderRole: 'PATIENT',
      content: 'I have been having chest tightness and shortness of breath for two days, especially when walking up stairs.',
      timestamp: '2026-12-03T08:22:00.000Z',
    },
    {
      id: 'msg-2',
      senderId: 'doc-5',
      senderName: 'Dr. Fatuma Hassan',
      senderRole: 'DOCTOR',
      content: 'Thank you for sharing that. Do you also experience pain radiating to your arm or jaw, or any dizziness?',
      timestamp: '2026-12-03T09:10:00.000Z',
    },
    {
      id: 'msg-3',
      senderId: '1',
      senderName: 'John Doe',
      senderRole: 'PATIENT',
      content: 'Yes, sometimes a dull ache in the left arm. No dizziness.',
      timestamp: '2026-12-03T09:25:00.000Z',
    },
    {
      id: 'msg-4',
      senderId: 'doc-5',
      senderName: 'Dr. Fatuma Hassan',
      senderRole: 'DOCTOR',
      content: 'Given these symptoms, I recommend an in-person examination with an ECG. Please visit the hospital at your earliest convenience.',
      timestamp: '2026-12-04T14:05:00.000Z',
    },
  ],
  'con-1002': [
    {
      id: 'msg-5',
      senderId: '1',
      senderName: 'John Doe',
      senderRole: 'PATIENT',
      content: 'I have had a persistent cough and mild fever for the past four days.',
      timestamp: '2026-12-04T10:05:00.000Z',
    },
    {
      id: 'msg-6',
      senderId: 'doc-1',
      senderName: 'Dr. Amina Yusuf',
      senderRole: 'DOCTOR',
      content: 'Is the cough dry or productive? Any chest pain or difficulty breathing?',
      timestamp: '2026-12-05T07:45:00.000Z',
    },
  ],
  'con-1003': [],
  'con-1004': [
    {
      id: 'msg-7',
      senderId: '1',
      senderName: 'John Doe',
      senderRole: 'PATIENT',
      content: 'My child has had diarrhoea since yesterday.',
      timestamp: '2026-11-28T09:15:00.000Z',
    },
  ],
};

/* ----------------------------- Consultation accessors ---------------------------- */

export const getConsultation = (id) =>
  fetchWithFallback(
    () => axiosClient.get(`/consultations/${id}`),
    () => {
      const consultation = mockConsultations.find((c) => c.id === id);
      if (!consultation) {
        return { consultation: null, messages: [] };
      }
      return {
        consultation,
        messages: mockConsultationMessages[id] || [],
      };
    }
  );

export const createConsultation = (departmentId, initialMessage) =>
  fetchWithFallback(
    () =>
      axiosClient.post('/consultations', { departmentId, initialMessage }),
    () => {
      const department = mockDepartments.find((d) => d.id === departmentId);
      const doctor = department?.doctors?.[0];
      const newConsultation = {
        id: `con-${Date.now()}`,
        status: 'OPEN',
        paymentStatus: 'PENDING',
        patientId: '1',
        doctorId: doctor?.id || null,
        doctorName: doctor?.name || 'Awaiting assignment',
        departmentName: department?.name || 'General',
        serviceFee: department?.serviceFee || 0,
        virtualCallLink: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        prescriptionId: null,
      };
      mockConsultations.unshift(newConsultation);
      mockConsultationMessages[newConsultation.id] = initialMessage
        ? [
            {
              id: `msg-${Date.now()}`,
              senderId: '1',
              senderName: 'John Doe',
              senderRole: 'PATIENT',
              content: initialMessage,
              timestamp: new Date().toISOString(),
            },
          ]
        : [];
      return { consultation: newConsultation };
    }
  );

export const sendMessage = (consultationId, content) =>
  fetchWithFallback(
    () =>
      axiosClient.post(`/consultations/${consultationId}/messages`, { content }),
    () => {
      const message = {
        id: `msg-${Date.now()}`,
        senderId: '1',
        senderName: 'John Doe',
        senderRole: 'PATIENT',
        content,
        timestamp: new Date().toISOString(),
      };
      if (!mockConsultationMessages[consultationId]) {
        mockConsultationMessages[consultationId] = [];
      }
      mockConsultationMessages[consultationId].push(message);
      return { message };
    }
  );

export const payConsultation = (consultationId) =>
  fetchWithFallback(
    () => axiosClient.post(`/consultations/${consultationId}/pay`),
    () => {
      const consultation = mockConsultations.find((c) => c.id === consultationId);
      if (consultation) {
        consultation.paymentStatus = 'PAID';
        consultation.updatedAt = new Date().toISOString();
      }
      return { consultation };
    }
  );

export const updateConsultationStatus = (consultationId, status) =>
  fetchWithFallback(
    () => axiosClient.patch(`/consultations/${consultationId}/status`, { status }),
    () => {
      const consultation = mockConsultations.find((c) => c.id === consultationId);
      if (consultation) {
        consultation.status = status;
        consultation.updatedAt = new Date().toISOString();
      }
      return { consultation };
    }
  );

export const setVirtualCallLink = (consultationId, virtualCallLink) =>
  fetchWithFallback(
    () =>
      axiosClient.patch(`/consultations/${consultationId}/virtual-call`, {
        virtualCallLink,
      }),
    () => {
      const consultation = mockConsultations.find((c) => c.id === consultationId);
      if (consultation) {
        consultation.virtualCallLink = virtualCallLink;
        consultation.updatedAt = new Date().toISOString();
      }
      return { consultation };
    }
  );/* ---------------------------- Prescription accessors --------------------------- */

export const getPrescription = (id) =>
  fetchWithFallback(
    () => axiosClient.get(`/prescriptions/${id}`),
    () => {
      const prescription = mockPrescriptions.find((p) => p.id === id);
      return { prescription: prescription || null };
    }
  );

export const verifyPrescription = (code) =>
  fetchWithFallback(
    () => axiosClient.get(`/prescriptions/verify/${code}`),
    () => {
      const prescription = mockPrescriptions.find((p) => p.verificationCode === code);
      return { prescription: prescription || null, verified: !!prescription };
    }
  );/* ------------------------------- Doctor accessors ------------------------------ */

export const getDoctorQueue = () =>
  fetchWithFallback(
    () => axiosClient.get('/consultations/doctor/queue'),
    () => {
      // In mock mode, return all consultations (backend filters by doctorId in real mode)
      return { consultations: mockConsultations };
    }
  );

export const issuePrescription = (consultationId, payload) =>
  fetchWithFallback(
    () => axiosClient.post(`/consultations/${consultationId}/prescriptions`, payload),
    () => {
      const consultation = mockConsultations.find((c) => c.id === consultationId);
      if (!consultation) {
        throw { status: 404, message: 'Consultation not found.' };
      }

      // Check if prescription already exists
      if (consultation.prescriptionId) {
        throw { status: 409, message: 'A prescription has already been issued for this consultation.' };
      }

      // Generate new prescription
      const newPrescription = {
        id: `rx-${Date.now()}`,
        verificationCode: `HOSP-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
        issuedDate: new Date().toISOString(),
        patientName: 'John Doe', // In real mode, backend fills this from consultation
        doctorName: consultation.doctorName || 'Dr. Demo',
        department: consultation.departmentName || 'General',
        hospitalName: 'Mji Bora Memorial Hospital',
        status: 'VERIFIED',
        hospitalStampUrl: '',
        medications: payload.medications,
        notes: payload.notes || '',
      };

      mockPrescriptions.push(newPrescription);
      consultation.prescriptionId = newPrescription.id;
      consultation.updatedAt = new Date().toISOString();

      return { prescription: newPrescription };
    }
  );/* -------------------------------- Admin accessors ------------------------------- */

// Mock doctors list (in real mode, backend returns all registered doctors)
export const mockDoctors = [
  { id: 'doc-1', name: 'Dr. Amina Yusuf', email: 'amina@hospital.com', department: 'General Outpatient', specialization: 'General Practitioner', status: 'ACTIVE', joinedAt: '2025-06-15T10:00:00.000Z' },
  { id: 'doc-2', name: 'Dr. Peter Kimani', email: 'peter@hospital.com', department: 'General Outpatient', specialization: 'Family Medicine', status: 'ACTIVE', joinedAt: '2025-07-20T10:00:00.000Z' },
  { id: 'doc-3', name: 'Dr. Grace Wanjiru', email: 'grace@hospital.com', department: 'Pediatrics', specialization: 'Pediatrician', status: 'ACTIVE', joinedAt: '2025-08-10T10:00:00.000Z' },
  { id: 'doc-4', name: 'Dr. Samuel Otieno', email: 'samuel@hospital.com', department: 'Dermatology', specialization: 'Dermatologist', status: 'ACTIVE', joinedAt: '2025-09-05T10:00:00.000Z' },
  { id: 'doc-5', name: 'Dr. Fatuma Hassan', email: 'fatuma@hospital.com', department: 'Cardiology', specialization: 'Cardiologist', status: 'ACTIVE', joinedAt: '2025-10-12T10:00:00.000Z' },
  { id: 'doc-6', name: 'Dr. Alice Njeri', email: 'alice@hospital.com', department: 'Maternal & Antenatal', specialization: 'Obstetrics & Gynaecology', status: 'INACTIVE', joinedAt: '2025-11-01T10:00:00.000Z' },
];

export const getAdminDoctors = () =>
  fetchWithFallback(
    () => axiosClient.get('/admin/doctors'),
    () => ({ doctors: mockDoctors })
  );

export const updateDoctorStatus = (doctorId, status) =>
  fetchWithFallback(
    () => axiosClient.patch(`/admin/doctors/${doctorId}/status`, { status }),
    () => {
      const doctor = mockDoctors.find((d) => d.id === doctorId);
      if (doctor) doctor.status = status;
      return { doctor };
    }
  );

export const getAdminDepartments = () =>
  fetchWithFallback(
    () => axiosClient.get('/admin/departments'),
    () => ({ departments: mockDepartments })
  );

export const createDepartment = (payload) =>
  fetchWithFallback(
    () => axiosClient.post('/admin/departments', payload),
    () => {
      const newDepartment = {
        id: `dep-${Date.now()}`,
        name: payload.name,
        description: payload.description,
        serviceFee: payload.serviceFee,
        icon: payload.icon || '🏥',
        services: payload.services || [],
        doctors: [],
      };
      mockDepartments.push(newDepartment);
      return { department: newDepartment };
    }
  );

export const updateDepartment = (departmentId, payload) =>
  fetchWithFallback(
    () => axiosClient.patch(`/admin/departments/${departmentId}`, payload),
    () => {
      const department = mockDepartments.find((d) => d.id === departmentId);
      if (department) {
        Object.assign(department, payload);
      }
      return { department };
    }
  );

export const getAdminPayments = () =>
  fetchWithFallback(
    () => axiosClient.get('/admin/payments'),
    () => {
      // In mock mode, derive payments from consultations
      const payments = mockConsultations.map((c) => ({
        id: `pay-${c.id}`,
        consultationId: c.id,
        patientName: 'John Doe',
        departmentName: c.departmentName,
        doctorName: c.doctorName,
        amount: c.serviceFee,
        status: c.paymentStatus,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
      }));
      return { payments };
    }
  );