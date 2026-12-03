"use client";

import { scheduleEffect } from "@/lib/schedule-effect";

import { useEffect, useState, useCallback, useMemo } from "react";
import DoctorLayout from "@/components/doctor/DoctorLayout";
import {
  Appointment,
  Consultation,
  DoctorProfile,
  NotificationItem,
  fetchDoctorMe,
  fetchDoctorConsultations,
  fetchDoctorAppointments,
  fetchConsultationById,
  createConsultation,
  fetchPatientNotifications,
} from "@/lib/api";

function formatLocalDate(dateStr?: string): string {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function DoctorConsultationsPage() {
  const [doctor, setDoctor] = useState<DoctorProfile | null>(null);
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Detail modal
  const [selectedConsultation, setSelectedConsultation] = useState<Consultation | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Create form
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [appointmentId, setAppointmentId] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(
    null
  );

  const showToast = (type: "success" | "error", message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [docProfile, consultsData, appsData, notifsData] = await Promise.all([
        fetchDoctorMe(),
        fetchDoctorConsultations(),
        fetchDoctorAppointments(),
        fetchPatientNotifications(),
      ]);
      setDoctor(docProfile);
      setConsultations(consultsData || []);
      setAppointments(appsData || []);
      setNotifications(notifsData || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load consultations.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => scheduleEffect(() => {
    loadData();
  }), [loadData]);

  // Only CONFIRMED or COMPLETED appointments without an existing consultation
  const eligibleAppointments = useMemo(() => {
    const existingAppIds = new Set(consultations.map((c) => c.appointmentId));
    return appointments.filter(
      (a) =>
        (a.status === "CONFIRMED" || a.status === "COMPLETED") &&
        !existingAppIds.has(a.id)
    );
  }, [appointments, consultations]);

  const handleViewDetail = async (id: string) => {
    setDetailLoading(true);
    try {
      const detail = await fetchConsultationById(id);
      setSelectedConsultation(detail);
    } catch (err: unknown) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Failed to load consultation details."
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!appointmentId) {
      setFormError("Please select an eligible appointment.");
      return;
    }
    if (!diagnosis.trim()) {
      setFormError("Diagnosis is required.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await createConsultation({
        appointmentId,
        diagnosis: diagnosis.trim(),
        ...(symptoms.trim() && { symptoms: symptoms.trim() }),
        ...(notes.trim() && { notes: notes.trim() }),
      });
      setConsultations((prev) => [created, ...prev]);
      setShowCreateForm(false);
      setAppointmentId("");
      setDiagnosis("");
      setSymptoms("");
      setNotes("");
      showToast("success", "Consultation recorded successfully.");
    } catch (err: unknown) {
      setFormError(
        err instanceof Error ? err.message : "Failed to create consultation."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const filteredConsultations = consultations.filter((c) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    const patientName = `${c.appointment?.patient?.user?.firstName || ""} ${c.appointment?.patient?.user?.lastName || ""}`.toLowerCase();
    return (
      patientName.includes(q) ||
      c.diagnosis.toLowerCase().includes(q) ||
      (c.symptoms || "").toLowerCase().includes(q)
    );
  });

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <DoctorLayout
      doctor={doctor}
      unreadNotificationsCount={unreadCount}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
    >
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium flex items-center gap-2 ${
            toast.type === "success"
              ? "bg-teal-900 text-teal-100 border-teal-700"
              : "bg-rose-900 text-rose-100 border-rose-700"
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">
            {toast.type === "success" ? "check_circle" : "error"}
          </span>
          <span>{toast.message}</span>
        </div>
      )}

      <div className="flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold font-headline-lg text-slate-900">
              Consultations
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Review clinical consultation notes and record new consultations.
            </p>
          </div>
          <button
            onClick={() => setShowCreateForm((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-sm font-semibold shadow-sm w-fit cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">
              {showCreateForm ? "close" : "add"}
            </span>
            <span>{showCreateForm ? "Close Form" : "New Consultation"}</span>
          </button>
        </div>

        {showCreateForm && (
          <form
            onSubmit={handleCreate}
            className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-4"
          >
            <h2 className="font-bold text-slate-900 text-base pb-2 border-b border-slate-100">
              Record Consultation
            </h2>

            {formError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium">
                {formError}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Eligible Appointment (Confirmed / Completed)
              </label>
              <select
                value={appointmentId}
                onChange={(e) => setAppointmentId(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
              >
                <option value="">Select an appointment...</option>
                {eligibleAppointments.map((app) => {
                  const pName = app.patient?.user
                    ? `${app.patient.user.firstName} ${app.patient.user.lastName}`
                    : "Patient";
                  return (
                    <option key={app.id} value={app.id}>
                      {pName} — {formatLocalDate(app.appointmentDate)} ({app.status})
                    </option>
                  );
                })}
              </select>
              {eligibleAppointments.length === 0 && (
                <p className="text-xs text-amber-700 mt-1.5">
                  No confirmed or completed appointments without a consultation are available.
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Diagnosis *
              </label>
              <input
                type="text"
                required
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                placeholder="e.g. Mild sinus tachycardia"
                className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  Symptoms (Optional)
                </label>
                <textarea
                  rows={3}
                  value={symptoms}
                  onChange={(e) => setSymptoms(e.target.value)}
                  placeholder="Reported patient symptoms..."
                  className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  Clinical Notes (Optional)
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Assessment & follow-up instructions..."
                  className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting || eligibleAppointments.length === 0}
                className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-sm font-semibold disabled:opacity-50 cursor-pointer"
              >
                {submitting ? "Saving..." : "Save Consultation"}
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="space-y-3 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-24 bg-white rounded-2xl border border-slate-200/80" />
            ))}
          </div>
        ) : error ? (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-8 text-center">
            <p className="text-rose-700 font-semibold mb-3">{error}</p>
            <button
              onClick={loadData}
              className="px-5 py-2 bg-teal-600 text-white rounded-xl text-sm font-semibold cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : filteredConsultations.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center">
            <span className="material-symbols-outlined text-4xl text-slate-300 mb-2">
              clinical_notes
            </span>
            <h3 className="text-base font-bold text-slate-800">No consultations recorded</h3>
            <p className="text-sm text-slate-500 mt-1">
              Consultations created for confirmed or completed appointments appear here.
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 shadow-2xs">
            {filteredConsultations.map((c) => {
              const patientName = c.appointment?.patient?.user
                ? `${c.appointment.patient.user.firstName} ${c.appointment.patient.user.lastName}`
                : "Patient";
              return (
                <div
                  key={c.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/60"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-bold text-slate-900 text-sm">{patientName}</span>
                      <span className="text-xs text-slate-400">
                        {formatLocalDate(c.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-teal-800 mt-1">
                      Diagnosis: {c.diagnosis}
                    </p>
                    {c.notes && (
                      <p className="text-xs text-slate-600 mt-1 line-clamp-2">{c.notes}</p>
                    )}
                  </div>
                  <button
                    onClick={() => handleViewDetail(c.id)}
                    disabled={detailLoading}
                    className="px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shrink-0 cursor-pointer"
                  >
                    View Details
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Consultation Details Modal */}
      {selectedConsultation && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">Consultation Details</h3>
              <button
                onClick={() => setSelectedConsultation(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="py-4 space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Patient</span>
                <span className="font-semibold text-slate-900">
                  {selectedConsultation.appointment?.patient?.user
                    ? `${selectedConsultation.appointment.patient.user.firstName} ${selectedConsultation.appointment.patient.user.lastName}`
                    : "Patient"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Recorded On</span>
                <span className="text-slate-800">
                  {formatLocalDate(selectedConsultation.createdAt)}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block mb-1">Diagnosis</span>
                <p className="font-semibold text-slate-900 bg-teal-50/70 p-3 rounded-xl border border-teal-200/60">
                  {selectedConsultation.diagnosis}
                </p>
              </div>
              {selectedConsultation.symptoms && (
                <div>
                  <span className="text-slate-500 block mb-1">Symptoms</span>
                  <p className="text-slate-800 bg-slate-50 p-3 rounded-xl border border-slate-200/70">
                    {selectedConsultation.symptoms}
                  </p>
                </div>
              )}
              {selectedConsultation.notes && (
                <div>
                  <span className="text-slate-500 block mb-1">Clinical Notes</span>
                  <p className="text-slate-800 bg-slate-50 p-3 rounded-xl border border-slate-200/70">
                    {selectedConsultation.notes}
                  </p>
                </div>
              )}
            </div>
            <div className="pt-3 flex justify-end">
              <button
                onClick={() => setSelectedConsultation(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-sm font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </DoctorLayout>
  );
}
