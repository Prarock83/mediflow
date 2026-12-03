"use client";

import { scheduleEffect } from "@/lib/schedule-effect";

import { useEffect, useState, useCallback } from "react";
import DoctorLayout from "@/components/doctor/DoctorLayout";
import {
  Appointment,
  DoctorProfile,
  NotificationItem,
  fetchDoctorMe,
  fetchDoctorAppointments,
  fetchDoctorAppointmentById,
  updateDoctorAppointmentStatus,
  fetchPatientNotifications,
} from "@/lib/api";
import { formatTimeRange } from "@/lib/format";

type StatusFilter = "ALL" | "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";

function formatLocalDate(dateStr?: string): string {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getStatusBadge(status: Appointment["status"]) {
  switch (status) {
    case "PENDING":
      return "bg-amber-50 text-amber-800 border-amber-200";
    case "CONFIRMED":
      return "bg-teal-50 text-teal-800 border-teal-200";
    case "COMPLETED":
      return "bg-emerald-50 text-emerald-800 border-emerald-200";
    case "CANCELLED":
      return "bg-slate-100 text-slate-600 border-slate-200";
    case "NO_SHOW":
      return "bg-rose-50 text-rose-700 border-rose-200";
  }
}

export default function DoctorAppointmentsPage() {
  const [doctor, setDoctor] = useState<DoctorProfile | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [dateFilter, setDateFilter] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [selectedApp, setSelectedApp] = useState<Appointment | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [confirmAction, setConfirmAction] = useState<{
    id: string;
    status: "CANCELLED" | "NO_SHOW";
    patientName: string;
  } | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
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
      const [docProfile, appsData, notifsData] = await Promise.all([
        fetchDoctorMe(),
        fetchDoctorAppointments({
          ...(statusFilter !== "ALL" && { status: statusFilter }),
          ...(dateFilter && { date: dateFilter }),
        }),
        fetchPatientNotifications(),
      ]);
      setDoctor(docProfile);
      setAppointments(appsData || []);
      setNotifications(notifsData || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load appointments.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, dateFilter]);

  useEffect(() => scheduleEffect(() => {
    loadData();
  }), [loadData]);

  const handleOpenDetail = async (id: string) => {
    setDetailLoading(true);
    try {
      const detail = await fetchDoctorAppointmentById(id);
      setSelectedApp(detail);
    } catch (err: unknown) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Unable to load appointment details."
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const handleStatusChange = async (
    id: string,
    newStatus: "CONFIRMED" | "CANCELLED" | "COMPLETED" | "NO_SHOW"
  ) => {
    setUpdatingId(id);
    try {
      const updated = await updateDoctorAppointmentStatus(id, newStatus);
      setAppointments((prev) => prev.map((a) => (a.id === id ? updated : a)));
      if (selectedApp?.id === id) setSelectedApp(updated);
      setConfirmAction(null);
      showToast("success", `Appointment marked as ${newStatus.toLowerCase().replace("_", " ")}.`);
    } catch (err: unknown) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Failed to update appointment status."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredAppointments = appointments.filter((app) => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return true;
    const patientName = `${app.patient?.user?.firstName || ""} ${app.patient?.user?.lastName || ""}`.toLowerCase();
    const reason = (app.reason || "").toLowerCase();
    return patientName.includes(query) || reason.includes(query);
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
              Appointments
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Review, filter, and manage patient appointment status transitions.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
              aria-label="Filter by date"
            />
            {dateFilter && (
              <button
                onClick={() => setDateFilter("")}
                className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-xl cursor-pointer"
              >
                Clear Date
              </button>
            )}
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex flex-wrap gap-1.5 bg-white p-1.5 rounded-xl border border-slate-200/80 shadow-2xs w-fit">
          {(["ALL", "PENDING", "CONFIRMED", "COMPLETED", "CANCELLED", "NO_SHOW"] as const).map(
            (tab) => (
              <button
                key={tab}
                onClick={() => setStatusFilter(tab)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  statusFilter === tab
                    ? "bg-teal-600 text-white shadow-2xs"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {tab === "ALL" ? "All" : tab.replace("_", " ")}
              </button>
            )
          )}
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4 animate-pulse">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-16 bg-slate-100 rounded-xl" />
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
        ) : filteredAppointments.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center">
            <span className="material-symbols-outlined text-4xl text-slate-300 mb-2">
              calendar_today
            </span>
            <h3 className="text-base font-bold text-slate-800">No appointments found</h3>
            <p className="text-sm text-slate-500 mt-1">
              No appointments match the selected filters.
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs divide-y divide-slate-100">
            {filteredAppointments.map((app) => {
              const patientName = app.patient?.user
                ? `${app.patient.user.firstName} ${app.patient.user.lastName}`
                : "Patient";
              const isBusy = updatingId === app.id;

              return (
                <div
                  key={app.id}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors"
                >
                  <div className="flex flex-col gap-1 min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-bold text-slate-900 text-sm">{patientName}</span>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getStatusBadge(
                          app.status
                        )}`}
                      >
                        {app.status}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                      <span>{formatLocalDate(app.appointmentDate)}</span>
                      <span>•</span>
                      <span>{formatTimeRange(app.startTime, app.endTime)}</span>
                      {app.patient?.user?.email && (
                        <>
                          <span>•</span>
                          <span>{app.patient.user.email}</span>
                        </>
                      )}
                    </div>
                    {app.reason && (
                      <p className="text-xs text-slate-600 mt-1">Reason: {app.reason}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleOpenDetail(app.id)}
                      disabled={detailLoading}
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
                    >
                      Details
                    </button>

                    {app.status === "PENDING" && (
                      <>
                        <button
                          disabled={isBusy}
                          onClick={() => handleStatusChange(app.id, "CONFIRMED")}
                          className="px-3 py-1.5 text-xs font-bold rounded-lg bg-teal-600 hover:bg-teal-700 text-white disabled:opacity-50 cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          disabled={isBusy}
                          onClick={() =>
                            setConfirmAction({
                              id: app.id,
                              status: "CANCELLED",
                              patientName,
                            })
                          }
                          className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </>
                    )}

                    {app.status === "CONFIRMED" && (
                      <>
                        <button
                          disabled={isBusy}
                          onClick={() => handleStatusChange(app.id, "COMPLETED")}
                          className="px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50 cursor-pointer"
                        >
                          Mark Completed
                        </button>
                        <button
                          disabled={isBusy}
                          onClick={() =>
                            setConfirmAction({
                              id: app.id,
                              status: "NO_SHOW",
                              patientName,
                            })
                          }
                          className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                        >
                          No Show
                        </button>
                        <button
                          disabled={isBusy}
                          onClick={() =>
                            setConfirmAction({
                              id: app.id,
                              status: "CANCELLED",
                              patientName,
                            })
                          }
                          className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Appointment Details Modal */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">Appointment Details</h3>
              <button
                onClick={() => setSelectedApp(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="py-4 space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Patient</span>
                <span className="font-semibold text-slate-900">
                  {selectedApp.patient?.user
                    ? `${selectedApp.patient.user.firstName} ${selectedApp.patient.user.lastName}`
                    : "Patient"}
                </span>
              </div>
              {selectedApp.patient?.user?.email && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Email</span>
                  <span className="text-slate-800">{selectedApp.patient.user.email}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">Date</span>
                <span className="font-medium text-slate-900">
                  {formatLocalDate(selectedApp.appointmentDate)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Time</span>
                <span className="font-medium text-slate-900">
                  {formatTimeRange(selectedApp.startTime, selectedApp.endTime)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Status</span>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getStatusBadge(
                    selectedApp.status
                  )}`}
                >
                  {selectedApp.status}
                </span>
              </div>
              {selectedApp.reason && (
                <div className="pt-2 border-t border-slate-100">
                  <span className="text-slate-500 block mb-1">Reason for Visit</span>
                  <p className="text-slate-800 bg-slate-50 p-3 rounded-xl border border-slate-200/70">
                    {selectedApp.reason}
                  </p>
                </div>
              )}
            </div>
            <div className="pt-3 flex justify-end">
              <button
                onClick={() => setSelectedApp(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-sm font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Confirm Status Change</h3>
            <p className="text-sm text-slate-600 mt-2">
              Are you sure you want to mark{" "}
              <span className="font-semibold text-slate-900">{confirmAction.patientName}</span>
              &apos;s appointment as{" "}
              <span className="font-semibold">{confirmAction.status.replace("_", " ")}</span>?
              This action cannot be undone.
            </p>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
              >
                Keep Appointment
              </button>
              <button
                disabled={updatingId === confirmAction.id}
                onClick={() => handleStatusChange(confirmAction.id, confirmAction.status)}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
              >
                {updatingId === confirmAction.id ? "Updating..." : "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </DoctorLayout>
  );
}
