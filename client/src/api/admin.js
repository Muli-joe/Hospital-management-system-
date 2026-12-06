import axiosClient from './axiosClient';
import { getErrorMessage } from '../utils/errors';

// Runs a request and turns any failure into an Error with a friendly message.
async function call(fn) {
  try {
    return await fn();
  } catch (err) {
    throw new Error(getErrorMessage(err));
  }
}

const toDoctor = (d) => ({
  id: d.id,
  name: d.name,
  email: d.email,
  specialization: d.specialty ?? '',
  departmentId: d.departmentId ?? null,
  departmentName: d.department?.name ?? '',
  verified: Boolean(d.verified),
  joinedAt: d.createdAt,
});

const toDepartment = (d) => ({
  id: d.id,
  name: d.name,
  description: d.description ?? '',
  fee: Number(d.fee),
});

/* ------------------------------- Doctors ------------------------------- */

export const getAdminDoctors = () =>
  call(async () => {
    const { data } = await axiosClient.get('/admin/doctors');
    return { data: (data || []).map(toDoctor) };
  });

export const setDoctorVerified = (id, verified) =>
  call(async () => {
    const { data } = await axiosClient.patch(`/admin/doctors/${id}/verify`, { verified });
    return { data: toDoctor(data) };
  });

// departmentId: a number, or null to remove the department.
export const setDoctorDepartment = (id, departmentId) =>
  call(async () => {
    const { data } = await axiosClient.patch(`/admin/doctors/${id}/department`, { departmentId });
    return { data: toDoctor(data) };
  });

/* ----------------------------- Departments ----------------------------- */

export const getAdminDepartments = () =>
  call(async () => {
    const { data } = await axiosClient.get('/departments');
    return { data: (data || []).map(toDepartment) };
  });

export const createDepartment = (payload) =>
  call(async () => {
    const { data } = await axiosClient.post('/departments', payload);
    return { data: toDepartment(data) };
  });

export const updateDepartment = (id, payload) =>
  call(async () => {
    const { data } = await axiosClient.patch(`/departments/${id}`, payload);
    return { data: toDepartment(data) };
  });

export const deleteDepartment = (id) =>
  call(async () => {
    await axiosClient.delete(`/departments/${id}`);
    return { data: { id } };
  });

/* -------------------------- Payments and metrics ------------------------- */

export const getAdminPayments = (status) =>
  call(async () => {
    const { data } = await axiosClient.get('/admin/payments', { params: status ? { status } : {} });
    return { data: data || [] };
  });

export const getAdminMetrics = () =>
  call(async () => {
    const { data } = await axiosClient.get('/admin/metrics');
    return { data };
  });
