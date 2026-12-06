import axiosClient from './axiosClient';
import { getErrorMessage } from '../utils/errors';

// Demo only: lets a patient mark their own payment as paid (needs the backend flag too).
const SIMULATE_PAYMENT = import.meta.env.VITE_SIMULATE_PAYMENT === 'true';

// Runs a request and turns any failure into an Error with a friendly message.
async function call(fn) {
  try {
    return await fn();
  } catch (err) {
    if (err?.friendly) throw err;
    const friendly = new Error(getErrorMessage(err));
    friendly.friendly = true;
    throw friendly;
  }
}

// Consultations carry no fee, so look it up from the public departments list (cached).
let feesPromise = null;
function getFees() {
  if (!feesPromise) {
    feesPromise = axiosClient
      .get('/departments')
      .then(({ data }) =>
        Object.fromEntries((Array.isArray(data) ? data : []).map((d) => [d.id, Number(d.fee)])),
      )
      .catch(() => {
        feesPromise = null;
        return {};
      });
  }
  return feesPromise;
}

// API shape -> the shape the pages were built for.
function toConsultation(c, fees) {
  return {
    id: c.id,
    status: c.status,
    symptoms: c.symptoms,
    departmentId: c.departmentId,
    departmentName: c.department?.name ?? '',
    doctorName: c.doctor?.name ?? null,
    patientName: c.patient?.name ?? '',
    patientId: c.patientId ?? null,
    doctorId: c.doctorId ?? null,
    serviceFee: fees[c.departmentId],
    paymentId: c.payment?.id ?? null,
    paymentStatus: c.payment?.status ?? 'PENDING',
    virtualCallLink: c.virtualCallLink ?? null,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
  };
}

function toMessage(m) {
  return {
    id: m.id,
    senderId: m.senderId,
    senderName: m.sender?.name ?? '',
    senderRole: m.sender?.role,
    content: m.content,
    timestamp: m.createdAt,
  };
}

export const getMyConsultations = () =>
  call(async () => {
    const [{ data }, fees] = await Promise.all([axiosClient.get('/consultations'), getFees()]);
    return { data: (data || []).map((c) => toConsultation(c, fees)), notice: null };
  });

export const getMyPrescriptions = () =>
  call(async () => {
    const [{ data }, consultations] = await Promise.all([
      axiosClient.get('/prescriptions'),
      axiosClient.get('/consultations').catch(() => ({ data: [] })),
    ]);
    const departmentByConsultation = Object.fromEntries(
      (consultations.data || []).map((c) => [c.id, c.department?.name ?? '']),
    );
    return {
      data: (data || []).map((p) => ({
        id: p.id,
        verificationCode: p.verificationCode,
        consultationId: p.consultationId,
        doctorName: p.doctor?.name ?? '',
        department: departmentByConsultation[p.consultationId] ?? '',
        issuedDate: p.issuedAt,
        medications: [{ name: p.medication, dosage: p.dosage, instructions: p.instructions }],
      })),
      notice: null,
    };
  });

export const getConsultation = (id) =>
  call(async () => {
    const [c, m, fees] = await Promise.all([
      axiosClient.get(`/consultations/${id}`),
      // A doctor previewing an unclaimed case cannot read messages yet.
      axiosClient.get(`/consultations/${id}/messages`).catch(() => ({ data: [] })),
      getFees(),
    ]);
    return {
      data: { consultation: toConsultation(c.data, fees), messages: (m.data || []).map(toMessage) },
    };
  });

export const createConsultation = (departmentId, symptoms) =>
  call(async () => {
    const { data } = await axiosClient.post('/consultations', {
      departmentId: Number(departmentId),
      symptoms,
    });
    // Also post the symptoms as the first chat message so the doctor sees them in the thread.
    await axiosClient.post(`/consultations/${data.id}/messages`, { content: symptoms }).catch(() => null);
    const fees = await getFees();
    return { data: { consultation: toConsultation(data, fees) } };
  });

export const sendMessage = (consultationId, content) =>
  call(async () => {
    const { data } = await axiosClient.post(`/consultations/${consultationId}/messages`, { content });
    return { data: { message: toMessage(data) } };
  });

export const payConsultation = (consultationId) =>
  call(async () => {
    const { data: payment } = await axiosClient.post('/payments/initiate', {
      consultationId: Number(consultationId),
    });
    if (SIMULATE_PAYMENT) {
      await axiosClient.post(`/payments/${payment.id}/simulate`);
    }
    const { data } = await getConsultation(consultationId);
    return { data: { consultation: data.consultation } };
  });

export const updateConsultationStatus = (consultationId, status) =>
  call(async () => {
    const { data } = await axiosClient.patch(`/consultations/${consultationId}/status`, { status });
    return { data: { consultation: toConsultation(data, await getFees()) } };
  });

// A link sets it, null or empty removes it.
export const setVirtualCallLink = (consultationId, link) =>
  call(async () => {
    const { data } = link
      ? await axiosClient.patch(`/consultations/${consultationId}/call-link`, { virtualCallLink: link })
      : await axiosClient.delete(`/consultations/${consultationId}/call-link`);
    return { data: { consultation: toConsultation(data, await getFees()) } };
  });

// Doctor queue: own active cases plus unclaimed OPEN cases in the doctor's department.
// `payment` is an optional filter: PAID | PENDING | FAILED.
export const getDoctorQueue = (payment) =>
  call(async () => {
    const [{ data }, fees] = await Promise.all([
      axiosClient.get('/consultations/queue', { params: payment ? { payment } : {} }),
      getFees(),
    ]);
    return { data: (data || []).map((c) => toConsultation(c, fees)), notice: null };
  });

// One medication per prescription (that is how the backend stores it).
export const issuePrescription = ({ consultationId, medication, dosage, instructions }) =>
  call(async () => {
    const body = { consultationId: Number(consultationId), medication, dosage };
    if (instructions) body.instructions = instructions;
    const { data } = await axiosClient.post('/prescriptions', body);
    return { data: { prescription: data } };
  });
