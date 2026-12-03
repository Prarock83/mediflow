"use client";

import { scheduleEffect } from "@/lib/schedule-effect";

import { useEffect, useState, useCallback } from "react";
import DoctorLayout from "@/components/doctor/DoctorLayout";
import {
  DoctorAvailability,
  DoctorProfile,
  NotificationItem,
  fetchDoctorMe,
  fetchDoctorAvailabilities,
  createDoctorAvailability,
  updateDoctorAvailability,
  deleteDoctorAvailability,
  fetchPatientNotifications,
} from "@/lib/api";
import { formatTimeRange } from "@/lib/format";

const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export default function DoctorAvailabilityPage() {
  const [doctor, setDoctor] = useState<DoctorProfile | null>(null);
  const [availabilities, setAvailabilities] = useState<DoctorAvailability[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [dayOfWeek, setDayOfWeek] = useState<number>(1);
  const [startTime, setStartTime] = useState<string>("09:00");
  const [endTime, setEndTime] = useState<string>("17:00");
  const [slotDuration, setSlotDuration] = useState<number>(30);
  const [isAvailable, setIsAvailable] = useState<boolean>(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<DoctorAvailability | null>(null);
  const [deleting, setDeleting] = useState(false);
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
      const [docProfile, availData, notifsData] = await Promise.all([
        fetchDoctorMe(),
        fetchDoctorAvailabilities(),
        fetchPatientNotifications(),
      ]);
      setDoctor(docProfile);
      setAvailabilities(availData || []);
      setNotifications(notifsData || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load availability.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => scheduleEffect(() => {
    loadData();
  }), [loadData]);

  const resetForm = () => {
    setEditingId(null);
    setDayOfWeek(1);
    setStartTime("09:00");
    setEndTime("17:00");
    setSlotDuration(30);
    setIsAvailable(true);
    setFormError(null);
  };

  const handleEdit = (slot: DoctorAvailability) => {
    setEditingId(slot.id);
    setDayOfWeek(slot.dayOfWeek);
    setStartTime(slot.startTime);
    setEndTime(slot.endTime);
    setSlotDuration(slot.slotDuration);
    setIsAvailable(slot.isAvailable);
    setFormError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (startTime >= endTime) {
      setFormError("Start time must be earlier than end time.");
      return;
    }

    // Client-side overlap check for the same day
    const overlapping = availabilities.some(
      (slot) =>
        slot.id !== editingId &&
        slot.dayOfWeek === dayOfWeek &&
        startTime < slot.endTime &&
        endTime > slot.startTime
    );
    if (overlapping) {
      setFormError(`This window overlaps with an existing ${DAYS[dayOfWeek]} slot.`);
      return;
    }

    setSubmitting(true);
    try {
      if (editingId) {
        const updated = await updateDoctorAvailability(editingId, {
          dayOfWeek,
          startTime,
          endTime,
          slotDuration,
          isAvailable,
        });
        setAvailabilities((prev) =>
          prev.map((a) => (a.id === editingId ? updated : a))
        );
        showToast("success", "Availability window updated.");
      } else {
        const created = await createDoctorAvailability({
          dayOfWeek,
          startTime,
          endTime,
          slotDuration,
          isAvailable,
        });
        setAvailabilities((prev) => [...prev, created]);
        showToast("success", "Availability window created.");
      }
      resetForm();
    } catch (err: unknown) {
      setFormError(
        err instanceof Error ? err.message : "Failed to save availability window."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteDoctorAvailability(deleteTarget.id);
      setAvailabilities((prev) => prev.filter((a) => a.id !== deleteTarget.id));
      if (editingId === deleteTarget.id) resetForm();
      setDeleteTarget(null);
      showToast("success", "Availability window deleted.");
    } catch (err: unknown) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Failed to delete availability window."
      );
    } finally {
      setDeleting(false);
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <DoctorLayout doctor={doctor} unreadNotificationsCount={unreadCount}>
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
        <div>
          <h1 className="text-2xl font-bold font-headline-lg text-slate-900">
            Availability Schedule
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Configure weekly consultation windows and appointment slot durations.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Form Card */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs flex flex-col gap-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="font-bold text-slate-900 text-base">
                {editingId ? "Edit Availability Window" : "Add Availability Window"}
              </h2>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            {formError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium">
                {formError}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Day of Week
              </label>
              <select
                value={dayOfWeek}
                onChange={(e) => setDayOfWeek(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
              >
                {DAYS.map((day, idx) => (
                  <option key={day} value={idx}>
                    {day}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  Start Time
                </label>
                <input
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  End Time
                </label>
                <input
                  type="time"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Slot Duration (minutes)
              </label>
              <select
                value={slotDuration}
                onChange={(e) => setSlotDuration(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
              >
                <option value={15}>15 minutes</option>
                <option value={20}>20 minutes</option>
                <option value={30}>30 minutes</option>
                <option value={45}>45 minutes</option>
                <option value={60}>60 minutes</option>
              </select>
            </div>

            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
                className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              <span>Active for patient booking</span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-xl text-sm shadow-sm disabled:opacity-50 cursor-pointer"
            >
              {submitting
                ? "Saving..."
                : editingId
                  ? "Update Window"
                  : "Add Availability Window"}
            </button>
          </form>

          {/* List Card */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs">
            <h2 className="font-bold text-slate-900 text-base pb-3 border-b border-slate-100">
              Configured Windows
            </h2>

            {loading ? (
              <div className="space-y-3 mt-4 animate-pulse">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-14 bg-slate-100 rounded-xl" />
                ))}
              </div>
            ) : error ? (
              <div className="py-8 text-center">
                <p className="text-rose-600 text-sm mb-3">{error}</p>
                <button
                  onClick={loadData}
                  className="px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Retry
                </button>
              </div>
            ) : availabilities.length === 0 ? (
              <div className="py-12 text-center">
                <span className="material-symbols-outlined text-4xl text-slate-300 mb-2">
                  schedule
                </span>
                <p className="text-sm font-semibold text-slate-700">
                  No availability windows configured
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Add a weekly time window using the form so patients can book slots.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 mt-2">
                {availabilities
                  .slice()
                  .sort((a, b) =>
                    a.dayOfWeek !== b.dayOfWeek
                      ? a.dayOfWeek - b.dayOfWeek
                      : a.startTime.localeCompare(b.startTime)
                  )
                  .map((slot) => (
                    <div
                      key={slot.id}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 text-sm">
                            {DAYS[slot.dayOfWeek] ?? `Day ${slot.dayOfWeek}`}
                          </span>
                          <span
                            className={`text-[11px] px-2 py-0.5 rounded-full font-semibold border ${
                              slot.isAvailable
                                ? "bg-teal-50 text-teal-700 border-teal-200"
                                : "bg-slate-100 text-slate-500 border-slate-200"
                            }`}
                          >
                            {slot.isAvailable ? "Active" : "Paused"}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">
                          {formatTimeRange(slot.startTime, slot.endTime)} •{" "}
                          {slot.slotDuration} min slots
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleEdit(slot)}
                          className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => setDeleteTarget(slot)}
                          className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Delete Confirmation */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Delete Availability Window</h3>
            <p className="text-sm text-slate-600 mt-2">
              Delete the{" "}
              <span className="font-semibold text-slate-900">
                {DAYS[deleteTarget.dayOfWeek]}
              </span>{" "}
              window ({formatTimeRange(deleteTarget.startTime, deleteTarget.endTime)})?
            </p>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                disabled={deleting}
                onClick={handleDelete}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </DoctorLayout>
  );
}
