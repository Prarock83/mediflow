const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001/api";

/**
 * Returns base fetch options for all authenticated API calls.
 * credentials: "include" sends the httpOnly session cookie automatically.
 * The token parameter is kept for backward compatibility but is ignored —
 * authentication is handled exclusively via the httpOnly cookie.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function getAuthHeaders(_token?: string): Record<string, string> {
  return { "Content-Type": "application/json" };
}

function authFetchOptions(method = "GET", body?: unknown): RequestInit {
  const opts: RequestInit = {
    method,
    credentials: "include",
    headers: { "Content-Type": "application/json" },
  };
  if (body !== undefined) {
    opts.body = JSON.stringify(body);
  }
  return opts;
}

async function apiFetch(url: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(url, init);
  if (res.status === 401) {
    if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
      localStorage.removeItem("mediflow_user");
      const currentPath = window.location.pathname;
      window.location.href = `/login?next=${encodeURIComponent(currentPath)}`;
    }
  }
  return res;
}

export interface DoctorUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  role?: string;
}

export interface DoctorSpecialization {
  id: string;
  name: string;
  description?: string;
}

export interface DoctorProfile {
  id: string;
  userId: string;
  licenseNumber: string;
  experienceYears: number;
  bio?: string;
  consultationFee: number;
  specialization?: DoctorSpecialization;
  user?: DoctorUser;
}

export interface AppointmentPatientUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
}

export interface AppointmentPatient {
  id: string;
  userId: string;
  user?: AppointmentPatientUser;
}

export interface Appointment {
  id: string;
  patientId: string;
  doctorId: string;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  status: "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";
  reason?: string;
  doctor?: DoctorProfile;
  patient?: AppointmentPatient;
}

export interface DoctorAvailability {
  id: string;
  doctorId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  slotDuration: number;
  isAvailable: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Consultation {
  id: string;
  appointmentId: string;
  doctorId: string;
  diagnosis: string;
  notes?: string | null;
  symptoms?: string | null;
  createdAt: string;
  updatedAt?: string;
  appointment?: Appointment;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface DoctorQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  specializationId?: string;
  minExperience?: number;
  maxFee?: number;
  sort?: "newest" | "experience" | "consultationFee";
}

export interface DoctorPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface DoctorsApiResponse {
  status: string;
  data: DoctorProfile[];
  pagination: DoctorPagination;
}

export async function fetchDoctors(
  params: DoctorQueryParams = {},
  token?: string
): Promise<DoctorsApiResponse> {
  const query = new URLSearchParams();
  if (params.page !== undefined) query.set("page", params.page.toString());
  if (params.limit !== undefined) query.set("limit", params.limit.toString());
  if (params.search) query.set("search", params.search);
  if (params.specializationId) query.set("specializationId", params.specializationId);
  if (params.minExperience !== undefined) query.set("minExperience", params.minExperience.toString());
  if (params.maxFee !== undefined) query.set("maxFee", params.maxFee.toString());
  if (params.sort) query.set("sort", params.sort);

  const queryString = query.toString();
  const url = `${API_BASE_URL}/doctors${queryString ? `?${queryString}` : ""}`;

  const response = await apiFetch(url, authFetchOptions());

  if (!response.ok) {
    throw new Error(`Failed to fetch doctors: ${response.status}`);
  }

  const data = await response.json();
  return {
    status: data.status || "success",
    data: data.data || [],
    pagination: data.pagination || {
      page: params.page || 1,
      limit: params.limit || 6,
      total: (data.data || []).length,
      totalPages: 1,
    },
  };
}

export async function fetchDoctorById(
  id: string,
  token?: string
): Promise<DoctorProfile> {
  const response = await apiFetch(`${API_BASE_URL}/doctors/${id}`, authFetchOptions());

  if (!response.ok) {
    throw new Error(`Failed to fetch doctor profile: ${response.status}`);
  }

  const data = await response.json();
  return data.data;
}

export interface DoctorSlotItem {
  startTime: string;
  endTime: string;
  available: boolean;
}

export interface DoctorSlotsResponse {
  doctorId: string;
  date: string;
  slots: DoctorSlotItem[];
}

export async function fetchDoctorSlots(
  doctorId: string,
  date: string,
  token?: string
): Promise<DoctorSlotsResponse> {
  const response = await apiFetch(
    `${API_BASE_URL}/doctors/${doctorId}/slots?date=${date}`,
    authFetchOptions()
  );

  if (!response.ok) {
    const errBody = await response.json().catch(() => null);
    throw new Error(
      errBody?.message || `Failed to fetch slots for date ${date}: ${response.status}`
    );
  }

  const data = await response.json();
  return data.data;
}


export async function fetchRecommendedDoctors(
  limit = 3,
  token?: string
): Promise<DoctorProfile[]> {
  try {
    const res = await fetchDoctors({ limit }, token);
    return res.data;

  } catch (error) {
    console.warn("API fetchRecommendedDoctors failed, using fallback:", error);
    return [];
  }
}

export async function fetchPatientAppointments(
  token?: string
): Promise<Appointment[]> {
  const response = await apiFetch(`${API_BASE_URL}/appointments/my`, authFetchOptions());

  if (!response.ok) {
    throw new ApiError(
      `Failed to fetch appointments: ${response.status}`,
      response.status
    );
  }

  const data = await response.json();
  return data.data || [];
}

export async function fetchPatientAppointmentById(
  id: string,
  token?: string
): Promise<Appointment | null> {
  const appointments = await fetchPatientAppointments(token);
  return appointments.find((app) => app.id === id) || null;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export interface PatientProfileData {
  id: string;
  userId: string;
  dateOfBirth?: string;
  gender?: string;
  bloodGroup?: string;
  address?: string;
  emergencyContact?: string;
  user?: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
  };
}

export interface CreateAppointmentPayload {
  doctorId: string;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  reason?: string;
}

export interface SavePatientProfilePayload {
  dateOfBirth?: string | null;
  gender?: string | null;
  bloodGroup?: string | null;
  address?: string | null;
  emergencyContact?: string | null;
}

export async function fetchPatientProfile(
  token?: string
): Promise<PatientProfileData> {
  const response = await apiFetch(`${API_BASE_URL}/patients/me`, authFetchOptions());

  if (!response.ok) {
    throw new ApiError(`Failed to fetch patient profile: ${response.status}`, response.status);
  }

  const data = await response.json();
  return data.data;
}

export async function updatePatientProfile(
  payload: SavePatientProfilePayload,
  token?: string
): Promise<PatientProfileData> {
  const response = await apiFetch(`${API_BASE_URL}/patients/me`, authFetchOptions("PUT", payload));

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      data?.message || `Failed to update patient profile: ${response.status}`,
      response.status
    );
  }

  return data.data;
}

export async function createPatientProfile(
  payload: SavePatientProfilePayload,
  token?: string
): Promise<PatientProfileData> {
  const response = await apiFetch(`${API_BASE_URL}/patients/profile`, authFetchOptions("POST", payload));

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      data?.message || `Failed to create patient profile: ${response.status}`,
      response.status
    );
  }

  return data.data;
}


export async function createAppointment(
  payload: CreateAppointmentPayload,
  token?: string
): Promise<Appointment> {
  const response = await apiFetch(`${API_BASE_URL}/appointments`, authFetchOptions("POST", payload));

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      data?.message || `Failed to create appointment: ${response.status}`,
      response.status
    );
  }

  return data.data;
}

export async function fetchNotifications(
  token?: string
): Promise<NotificationItem[]> {
  try {
    const response = await apiFetch(`${API_BASE_URL}/notifications/my`, authFetchOptions());
    if (!response.ok) {
      throw new Error(`Failed to fetch notifications: ${response.status}`);
    }
    const data = await response.json();
    return data.data || [];
  } catch (error) {
    console.warn("API fetchNotifications failed, using fallback:", error);
    return [];
  }
}

export async function fetchPatientNotifications(
  token?: string
): Promise<NotificationItem[]> {
  const response = await apiFetch(`${API_BASE_URL}/notifications/my`, authFetchOptions());

  if (!response.ok) {
    throw new ApiError(
      `Failed to fetch notifications: ${response.status}`,
      response.status
    );
  }

  const data = await response.json();
  return data.data || [];
}

export async function markNotificationAsRead(
  id: string,
  token?: string
): Promise<NotificationItem> {
  const response = await apiFetch(`${API_BASE_URL}/notifications/${id}/read`, authFetchOptions("PATCH"));

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      data?.message || `Failed to mark notification as read: ${response.status}`,
      response.status
    );
  }

  return data.data;
}

export async function deleteNotification(
  id: string,
  token?: string
): Promise<void> {
  const response = await apiFetch(`${API_BASE_URL}/notifications/${id}`, authFetchOptions("DELETE"));

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      data?.message || `Failed to delete notification: ${response.status}`,
      response.status
    );
  }
}


export interface MedicalRecordDocument {
  id: string;
  medicalRecordId: string;
  fileName: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
  uploadedAt: string;
}

export interface MedicalRecordPatientUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
}

export interface MedicalRecordPatient {
  id: string;
  userId: string;
  user?: MedicalRecordPatientUser;
}

export interface MedicalRecord {
  id: string;
  patientId: string;
  title: string;
  description?: string | null;
  recordDate: string;
  createdAt: string;
  updatedAt: string;
  patient?: MedicalRecordPatient;
  documents?: MedicalRecordDocument[];
}

export async function fetchPatientMedicalRecords(
  token?: string
): Promise<MedicalRecord[]> {
  const response = await apiFetch(`${API_BASE_URL}/medical-records/my`, authFetchOptions());

  if (!response.ok) {
    throw new ApiError(
      `Failed to fetch medical records: ${response.status}`,
      response.status
    );
  }

  const data = await response.json();
  return data.data || [];
}

export async function fetchPatientMedicalRecordById(
  id: string,
  token?: string
): Promise<MedicalRecord> {
  const response = await apiFetch(`${API_BASE_URL}/medical-records/${id}`, authFetchOptions());

  if (!response.ok) {
    throw new ApiError(
      `Failed to fetch medical record: ${response.status}`,
      response.status
    );
  }

  const data = await response.json();
  return data.data;
}

export interface PrescriptionItem {
  id: string;
  prescriptionId: string;
  medicationName: string;
  dosage: string;
  frequency: string;
  duration: string;
}

export interface PrescriptionDoctorUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
}

export interface PrescriptionDoctorSpecialization {
  id: string;
  name: string;
  description?: string;
}

export interface PrescriptionDoctor {
  id: string;
  userId: string;
  licenseNumber?: string;
  experienceYears?: number;
  user?: PrescriptionDoctorUser;
  specialization?: PrescriptionDoctorSpecialization;
}

export interface Prescription {
  id: string;
  consultationId: string;
  doctorId: string;
  patientId: string;
  instructions?: string | null;
  createdAt: string;
  updatedAt?: string;
  items: PrescriptionItem[];
  doctor?: PrescriptionDoctor;
}

export async function fetchPatientPrescriptions(
  token?: string
): Promise<Prescription[]> {
  const response = await apiFetch(`${API_BASE_URL}/prescriptions/my`, authFetchOptions());

  if (!response.ok) {
    throw new ApiError(
      `Failed to fetch prescriptions: ${response.status}`,
      response.status
    );
  }

  const data = await response.json();
  return data.data || [];
}

export async function fetchPatientPrescriptionById(
  id: string,
  token?: string
): Promise<Prescription> {
  const response = await apiFetch(`${API_BASE_URL}/prescriptions/${id}`, authFetchOptions());

  if (!response.ok) {
    throw new ApiError(
      `Failed to fetch prescription: ${response.status}`,
      response.status
    );
  }

  const data = await response.json();
  return data.data;
}

export async function fetchDoctorMe(
  token?: string
): Promise<DoctorProfile> {
  const response = await apiFetch(`${API_BASE_URL}/doctors/me`, authFetchOptions());

  if (!response.ok) {
    throw new ApiError(
      `Failed to fetch doctor profile: ${response.status}`,
      response.status
    );
  }

  const data = await response.json();
  return data.data;
}

export async function fetchDoctorAppointments(
  queryParams: { status?: string; date?: string } = {},
  token?: string
): Promise<Appointment[]> {
  const query = new URLSearchParams();
  if (queryParams.status) query.set("status", queryParams.status);
  if (queryParams.date) query.set("date", queryParams.date);

  const queryString = query.toString();
  const url = `${API_BASE_URL}/doctors/appointments${queryString ? `?${queryString}` : ""}`;

  const response = await apiFetch(url, authFetchOptions());

  if (!response.ok) {
    throw new ApiError(
      `Failed to fetch doctor appointments: ${response.status}`,
      response.status
    );
  }

  const data = await response.json();
  return data.data || [];
}

export async function fetchDoctorAppointmentById(
  id: string,
  token?: string
): Promise<Appointment> {
  const response = await apiFetch(`${API_BASE_URL}/doctors/appointments/${id}`, authFetchOptions());

  if (!response.ok) {
    throw new ApiError(
      `Failed to fetch doctor appointment: ${response.status}`,
      response.status
    );
  }

  const data = await response.json();
  return data.data;
}

export async function updateDoctorAppointmentStatus(
  id: string,
  status: "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED" | "NO_SHOW",
  token?: string
): Promise<Appointment> {
  const response = await apiFetch(`${API_BASE_URL}/doctors/appointments/${id}/status`, authFetchOptions("PATCH", { status }));

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      data?.message || `Failed to update appointment status: ${response.status}`,
      response.status
    );
  }

  return data.data;
}

export async function fetchDoctorConsultations(
  token?: string
): Promise<Consultation[]> {
  const response = await apiFetch(`${API_BASE_URL}/consultations/my`, authFetchOptions());

  if (!response.ok) {
    throw new ApiError(
      `Failed to fetch doctor consultations: ${response.status}`,
      response.status
    );
  }

  const data = await response.json();
  return data.data || [];
}

export async function fetchDoctorAvailabilities(
  token?: string
): Promise<DoctorAvailability[]> {
  const response = await apiFetch(`${API_BASE_URL}/doctors/availability`, authFetchOptions());

  if (!response.ok) {
    throw new ApiError(
      `Failed to fetch doctor availabilities: ${response.status}`,
      response.status
    );
  }

  const data = await response.json();
  return data.data || [];
}




