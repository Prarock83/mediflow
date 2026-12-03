"use client";

import { scheduleEffect } from "@/lib/schedule-effect";

import { useEffect, useState, useCallback } from "react";
import DoctorLayout from "@/components/doctor/DoctorLayout";
import {
  Appointment,
  DoctorProfile,
  MedicalRecord,
  NotificationItem,
  fetchDoctorMe,
  fetchPatientMedicalRecords,
  fetchPatientMedicalRecordById,
  fetchDoctorAppointments,
  createMedicalRecord,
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

export default function DoctorMedicalRecordsPage() {
  const [doctor, setDoctor] = useState<DoctorProfile | null>(null);
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const [selectedRecord, setSelectedRecord] = useState<MedicalRecord | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [appointmentId, setAppointmentId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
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
      const [docProfile, recordsData, appsData, notifsData] = await Promise.all([
        fetchDoctorMe(),
        fetchPatientMedicalRecords(),
        fetchDoctorAppointments(),
        fetchPatientNotifications(),
      ]);
      setDoctor(docProfile);
      setRecords(recordsData || []);
      setAppointments(appsData || []);
      setNotifications(notifsData || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load medical records.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => scheduleEffect(() => {
    loadData();
  }), [loadData]);

  const handleViewDetail = async (id: string) => {
    setDetailLoading(true);
    try {
      const detail = await fetchPatientMedicalRecordById(id);
      setSelectedRecord(detail);
    } catch (err: unknown) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Unable to load medical record."
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!appointmentId) {
      setFormError("Please select a patient appointment.");
      return;
    }
    if (!title.trim()) {
      setFormError("Record title is required.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await createMedicalRecord({
        appointmentId,
        title: title.trim(),
        ...(description.trim() && { description: description.trim() }),
      });
      setRecords((prev) => [created, ...prev]);
      setShowCreateForm(false);
      setAppointmentId("");
      setTitle("");
      setDescription("");
      showToast("success", "Medical record created.");
    } catch (err: unknown) {
      setFormError(
        err instanceof Error ? err.message : "Failed to create medical record."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const filteredRecords = records.filter((rec) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    const pName = `${rec.patient?.user?.firstName || ""} ${rec.patient?.user?.lastName || ""}`.toLowerCase();
    return (
      rec.title.toLowerCase().includes(q) ||
      pName.includes(q) ||
      (rec.description || "").toLowerCase().includes(q)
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
              Medical Records
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Authorized medical records for patients under your care.
            </p>
          </div>
          <button
            onClick={() => setShowCreateForm((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-sm font-semibold shadow-sm w-fit cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">
              {showCreateForm ? "close" : "add"}
            </span>
            <span>{showCreateForm ? "Close Form" : "Add Medical Record"}</span>
          </button>
        </div>

        {showCreateForm && (
          <form
            onSubmit={handleCreate}
            className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-4"
          >
            <h2 className="font-bold text-slate-900 text-base pb-2 border-b border-slate-100">
              Create Medical Record
            </h2>

            {formError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium">
                {formError}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Patient Appointment *
              </label>
              <select
                value={appointmentId}
                onChange={(e) => setAppointmentId(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-sm text-slate-900"
              >
                <option value="">Select an appointment...</option>
                {appointments.map((app) => {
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
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Resting ECG & Lipid Panel"
                className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Description (Optional)
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Clinical findings and diagnostic summary..."
                className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-sm text-slate-900"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting || appointments.length === 0}
                className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-sm font-semibold disabled:opacity-50 cursor-pointer"
              >
                {submitting ? "Saving..." : "Save Record"}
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
        ) : filteredRecords.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center">
            <span className="material-symbols-outlined text-4xl text-slate-300 mb-2">
              folder_shared
            </span>
            <h3 className="text-base font-bold text-slate-800">No medical records found</h3>
            <p className="text-sm text-slate-500 mt-1">
              Records for your authorized patients will appear here.
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 shadow-2xs">
            {filteredRecords.map((rec) => {
              const pName = rec.patient?.user
                ? `${rec.patient.user.firstName} ${rec.patient.user.lastName}`
                : "Patient";
              return (
                <div
                  key={rec.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/60"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-bold text-slate-900 text-sm">{rec.title}</span>
                      <span className="text-xs text-slate-400">
                        {formatLocalDate(rec.recordDate)}
                      </span>
                    </div>
                    <p className="text-xs text-teal-800 font-semibold mt-0.5">
                      Patient: {pName}
                    </p>
                    {rec.description && (
                      <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                        {rec.description}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => handleViewDetail(rec.id)}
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

      {/* Record Details Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">{selectedRecord.title}</h3>
              <button
                onClick={() => setSelectedRecord(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="py-4 space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Patient</span>
                <span className="font-semibold text-slate-900">
                  {selectedRecord.patient?.user
                    ? `${selectedRecord.patient.user.firstName} ${selectedRecord.patient.user.lastName}`
                    : "Patient"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Record Date</span>
                <span className="text-slate-800">
                  {formatLocalDate(selectedRecord.recordDate)}
                </span>
              </div>
              {selectedRecord.description && (
                <div>
                  <span className="text-slate-500 block mb-1">Description</span>
                  <p className="text-slate-800 bg-slate-50 p-3 rounded-xl border border-slate-200/70">
                    {selectedRecord.description}
                  </p>
                </div>
              )}
              {selectedRecord.documents && selectedRecord.documents.length > 0 && (
                <div>
                  <span className="text-slate-500 block mb-1">Attached Documents</span>
                  <ul className="space-y-1.5">
                    {selectedRecord.documents.map((doc) => (
                      <li
                        key={doc.id}
                        className="text-xs bg-slate-50 px-3 py-2 rounded-lg border border-slate-200/70 flex justify-between"
                      >
                        <span className="font-medium text-slate-800">{doc.fileName}</span>
                        <span className="text-slate-400">{doc.fileType}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <div className="pt-3 flex justify-end">
              <button
                onClick={() => setSelectedRecord(null)}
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
