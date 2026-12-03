"use client";

import { scheduleEffect } from "@/lib/schedule-effect";

import { useEffect, useState, useCallback, useMemo } from "react";
import DoctorLayout from "@/components/doctor/DoctorLayout";
import {
  Consultation,
  DoctorProfile,
  NotificationItem,
  Prescription,
  fetchDoctorMe,
  fetchPatientPrescriptions,
  fetchDoctorConsultations,
  fetchPatientPrescriptionById,
  createPrescription,
  fetchPatientNotifications,
} from "@/lib/api";

interface RxItemDraft {
  medicationName: string;
  dosage: string;
  frequency: string;
  duration: string;
}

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

export default function DoctorPrescriptionsPage() {
  const [doctor, setDoctor] = useState<DoctorProfile | null>(null);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const [selectedRx, setSelectedRx] = useState<Prescription | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Create form
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [consultationId, setConsultationId] = useState("");
  const [instructions, setInstructions] = useState("");
  const [items, setItems] = useState<RxItemDraft[]>([
    { medicationName: "", dosage: "", frequency: "", duration: "" },
  ]);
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
      const [docProfile, rxData, consultsData, notifsData] = await Promise.all([
        fetchDoctorMe(),
        fetchPatientPrescriptions(),
        fetchDoctorConsultations(),
        fetchPatientNotifications(),
      ]);
      setDoctor(docProfile);
      setPrescriptions(rxData || []);
      setConsultations(consultsData || []);
      setNotifications(notifsData || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load prescriptions.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => scheduleEffect(() => {
    loadData();
  }), [loadData]);

  // Consultations that don't already have a prescription
  const eligibleConsultations = useMemo(() => {
    const usedIds = new Set(prescriptions.map((p) => p.consultationId));
    return consultations.filter((c) => !usedIds.has(c.id));
  }, [consultations, prescriptions]);

  const handleAddItemRow = () => {
    setItems((prev) => [
      ...prev,
      { medicationName: "", dosage: "", frequency: "", duration: "" },
    ]);
  };

  const handleRemoveItemRow = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, field: keyof RxItemDraft, value: string) => {
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  const handleViewDetail = async (id: string) => {
    setDetailLoading(true);
    try {
      const detail = await fetchPatientPrescriptionById(id);
      setSelectedRx(detail);
    } catch (err: unknown) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Unable to load prescription details."
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!consultationId) {
      setFormError("Please select a consultation.");
      return;
    }

    const cleanedItems = items.map((i) => ({
      medicationName: i.medicationName.trim(),
      dosage: i.dosage.trim(),
      frequency: i.frequency.trim(),
      duration: i.duration.trim(),
    }));

    if (
      cleanedItems.length === 0 ||
      cleanedItems.some(
        (i) => !i.medicationName || !i.dosage || !i.frequency || !i.duration
      )
    ) {
      setFormError("All medication fields (name, dosage, frequency, duration) are required.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await createPrescription({
        consultationId,
        ...(instructions.trim() && { instructions: instructions.trim() }),
        items: cleanedItems,
      });
      setPrescriptions((prev) => [created, ...prev]);
      setShowCreateForm(false);
      setConsultationId("");
      setInstructions("");
      setItems([{ medicationName: "", dosage: "", frequency: "", duration: "" }]);
      showToast("success", "Prescription issued successfully.");
    } catch (err: unknown) {
      setFormError(
        err instanceof Error ? err.message : "Failed to create prescription."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const filteredPrescriptions = prescriptions.filter((rx) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    const pName = `${rx.patient?.user?.firstName || ""} ${rx.patient?.user?.lastName || ""}`.toLowerCase();
    const meds = rx.items.map((i) => i.medicationName.toLowerCase()).join(" ");
    return pName.includes(q) || meds.includes(q);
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
              Prescriptions
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              View issued prescriptions and prescribe medications for completed consultations.
            </p>
          </div>
          <button
            onClick={() => setShowCreateForm((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-sm font-semibold shadow-sm w-fit cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">
              {showCreateForm ? "close" : "add"}
            </span>
            <span>{showCreateForm ? "Close Form" : "Issue Prescription"}</span>
          </button>
        </div>

        {showCreateForm && (
          <form
            onSubmit={handleCreate}
            className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-4"
          >
            <h2 className="font-bold text-slate-900 text-base pb-2 border-b border-slate-100">
              Issue New Prescription
            </h2>

            {formError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium">
                {formError}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Consultation *
              </label>
              <select
                value={consultationId}
                onChange={(e) => setConsultationId(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
              >
                <option value="">Select a consultation...</option>
                {eligibleConsultations.map((c) => {
                  const pName = c.appointment?.patient?.user
                    ? `${c.appointment.patient.user.firstName} ${c.appointment.patient.user.lastName}`
                    : "Patient";
                  return (
                    <option key={c.id} value={c.id}>
                      {pName} — {c.diagnosis} ({formatLocalDate(c.createdAt)})
                    </option>
                  );
                })}
              </select>
              {eligibleConsultations.length === 0 && (
                <p className="text-xs text-amber-700 mt-1.5">
                  No consultations without a prescription are available. Record a consultation first.
                </p>
              )}
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Medications *
                </label>
                <button
                  type="button"
                  onClick={handleAddItemRow}
                  className="text-xs font-semibold text-teal-700 hover:underline cursor-pointer"
                >
                  + Add Medication
                </button>
              </div>

              {items.map((item, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/70 relative"
                >
                  <input
                    type="text"
                    required
                    placeholder="Medication name"
                    value={item.medicationName}
                    onChange={(e) =>
                      handleItemChange(idx, "medicationName", e.target.value)
                    }
                    className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Dosage (e.g. 25mg)"
                    value={item.dosage}
                    onChange={(e) => handleItemChange(idx, "dosage", e.target.value)}
                    className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Frequency (e.g. Once daily)"
                    value={item.frequency}
                    onChange={(e) => handleItemChange(idx, "frequency", e.target.value)}
                    className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      placeholder="Duration (e.g. 30 days)"
                      value={item.duration}
                      onChange={(e) => handleItemChange(idx, "duration", e.target.value)}
                      className="flex-1 min-w-0 px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm"
                    />
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveItemRow(idx)}
                        className="px-2 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                        aria-label="Remove medication"
                      >
                        <span className="material-symbols-outlined text-[18px]">delete</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Patient Instructions (Optional)
              </label>
              <textarea
                rows={2}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="e.g. Take with food in the morning."
                className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-sm text-slate-900"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting || eligibleConsultations.length === 0}
                className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-sm font-semibold disabled:opacity-50 cursor-pointer"
              >
                {submitting ? "Issuing..." : "Issue Prescription"}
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
        ) : filteredPrescriptions.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center">
            <span className="material-symbols-outlined text-4xl text-slate-300 mb-2">
              prescriptions
            </span>
            <h3 className="text-base font-bold text-slate-800">No prescriptions issued</h3>
            <p className="text-sm text-slate-500 mt-1">
              Prescriptions issued for consultations will appear here.
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 shadow-2xs">
            {filteredPrescriptions.map((rx) => {
              const pName = rx.patient?.user
                ? `${rx.patient.user.firstName} ${rx.patient.user.lastName}`
                : "Patient";
              return (
                <div
                  key={rx.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/60"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-bold text-slate-900 text-sm">{pName}</span>
                      <span className="text-xs text-slate-400">
                        {formatLocalDate(rx.createdAt)}
                      </span>
                    </div>
                    {rx.consultation?.diagnosis && (
                      <p className="text-xs text-teal-800 font-semibold mt-0.5">
                        Consultation: {rx.consultation.diagnosis}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {rx.items.map((item) => (
                        <span
                          key={item.id}
                          className="text-xs bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg border border-slate-200/70"
                        >
                          {item.medicationName} ({item.dosage})
                        </span>
                      ))}
                    </div>
                  </div>
                  <button
                    onClick={() => handleViewDetail(rx.id)}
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

      {/* Prescription Details Modal */}
      {selectedRx && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">Prescription Details</h3>
              <button
                onClick={() => setSelectedRx(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="py-4 space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Patient</span>
                <span className="font-semibold text-slate-900">
                  {selectedRx.patient?.user
                    ? `${selectedRx.patient.user.firstName} ${selectedRx.patient.user.lastName}`
                    : "Patient"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Issued On</span>
                <span className="text-slate-800">{formatLocalDate(selectedRx.createdAt)}</span>
              </div>
              {selectedRx.consultation?.diagnosis && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Diagnosis</span>
                  <span className="font-medium text-teal-800">
                    {selectedRx.consultation.diagnosis}
                  </span>
                </div>
              )}
              <div>
                <span className="text-slate-500 block mb-1.5">Medications</span>
                <div className="space-y-2">
                  {selectedRx.items.map((item) => (
                    <div
                      key={item.id}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200/70"
                    >
                      <p className="font-bold text-slate-900">
                        {item.medicationName} — {item.dosage}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {item.frequency} • Duration: {item.duration}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
              {selectedRx.instructions && (
                <div>
                  <span className="text-slate-500 block mb-1">Instructions</span>
                  <p className="text-slate-800 bg-slate-50 p-3 rounded-xl border border-slate-200/70">
                    {selectedRx.instructions}
                  </p>
                </div>
              )}
            </div>
            <div className="pt-3 flex justify-end">
              <button
                onClick={() => setSelectedRx(null)}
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
