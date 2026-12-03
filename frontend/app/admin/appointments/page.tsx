"use client";

import { scheduleEffect } from "@/lib/schedule-effect";

import { useEffect, useState, useCallback } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import {
  AdminPagination,
  Appointment,
  fetchAdminAppointments,
  fetchAdminAppointmentById,
  updateAdminAppointmentStatus,
} from "@/lib/api";
import { formatDoctorName, formatTimeRange } from "@/lib/format";

type StatusFilter = "" | "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";

export default function AdminAppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [pagination, setPagination] = useState<AdminPagination>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedApp, setSelectedApp] = useState<Appointment | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(
    null
  );

  const showToast = (type: "success" | "error", message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const loadAppointments = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetchAdminAppointments({
          page,
          limit: 10,
          ...(statusFilter && { status: statusFilter }),
          ...(dateFrom && { dateFrom }),
          ...(dateTo && { dateTo }),
          ...(searchQuery.trim() && { search: searchQuery.trim() }),
        });
        setAppointments(res.data || []);
        setPagination(res.pagination);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load appointments.");
      } finally {
        setLoading(false);
      }
    },
    [statusFilter, dateFrom, dateTo, searchQuery]
  );

  useEffect(() => scheduleEffect(() => {
    loadAppointments(1);
  }), [loadAppointments]);

  const handleStatusUpdate = async (
    id: string,
    status: "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED" | "NO_SHOW"
  ) => {
    setUpdatingId(id);
    try {
      const updated = await updateAdminAppointmentStatus(id, status);
      setAppointments((prev) => prev.map((a) => (a.id === id ? updated : a)));
      if (selectedApp?.id === id) setSelectedApp(updated);
      showToast("success", `Appointment status updated to ${status}.`);
    } catch (err: unknown) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Failed to update appointment status."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleViewDetail = async (id: string) => {
    try {
      const detail = await fetchAdminAppointmentById(id);
      setSelectedApp(detail);
    } catch (err: unknown) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Unable to load appointment details."
      );
    }
  };

  return (
    <AdminLayout
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Search appointments..."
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
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold font-headline-lg text-slate-900">
              Appointment Management
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Monitor all platform bookings, filter by date or status, and update states.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
              aria-label="Date from"
            />
            <span className="text-xs text-slate-400">to</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
              aria-label="Date to"
            />
            {(dateFrom || dateTo) && (
              <button
                onClick={() => {
                  setDateFrom("");
                  setDateTo("");
                }}
                className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-white p-1.5 rounded-xl border border-slate-200/80 w-fit">
          {(["", "PENDING", "CONFIRMED", "COMPLETED", "CANCELLED", "NO_SHOW"] as const).map(
            (st) => (
              <button
                key={st || "ALL"}
                onClick={() => setStatusFilter(st)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  statusFilter === st
                    ? "bg-teal-600 text-white shadow-2xs"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {st ? st.replace("_", " ") : "All"}
              </button>
            )
          )}
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-3 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-slate-100 rounded-xl" />
            ))}
          </div>
        ) : error ? (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-8 text-center">
            <p className="text-rose-700 font-semibold mb-3">{error}</p>
            <button
              onClick={() => loadAppointments(pagination.page)}
              className="px-5 py-2 bg-teal-600 text-white rounded-xl text-sm font-semibold cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : appointments.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center">
            <span className="material-symbols-outlined text-4xl text-slate-300 mb-2">
              calendar_today
            </span>
            <h3 className="text-base font-bold text-slate-800">No appointments found</h3>
            <p className="text-sm text-slate-500 mt-1">
              No bookings match your current filters.
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
            <div className="divide-y divide-slate-100">
              {appointments.map((app) => {
                const pName = app.patient?.user
                  ? `${app.patient.user.firstName} ${app.patient.user.lastName}`
                  : "Patient";
                const dName = formatDoctorName(
                  app.doctor?.user?.firstName,
                  app.doctor?.user?.lastName,
                  false
                );
                const isBusy = updatingId === app.id;

                return (
                  <div
                    key={app.id}
                    className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/60"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="font-bold text-slate-900 text-sm">
                          {pName} → {dName}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                          {app.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        {new Date(app.appointmentDate).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}{" "}
                        • {formatTimeRange(app.startTime, app.endTime)}
                      </p>
                      {app.reason && (
                        <p className="text-xs text-slate-600 mt-1">{app.reason}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        onClick={() => handleViewDetail(app.id)}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
                      >
                        Details
                      </button>
                      {app.status === "PENDING" && (
                        <>
                          <button
                            disabled={isBusy}
                            onClick={() => handleStatusUpdate(app.id, "CONFIRMED")}
                            className="px-3 py-1.5 text-xs font-bold rounded-lg bg-teal-600 hover:bg-teal-700 text-white cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            disabled={isBusy}
                            onClick={() => handleStatusUpdate(app.id, "CANCELLED")}
                            className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </>
                      )}
                      {app.status === "CONFIRMED" && (
                        <>
                          <button
                            disabled={isBusy}
                            onClick={() => handleStatusUpdate(app.id, "COMPLETED")}
                            className="px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                          >
                            Complete
                          </button>
                          <button
                            disabled={isBusy}
                            onClick={() => handleStatusUpdate(app.id, "CANCELLED")}
                            className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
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

            {pagination.totalPages > 1 && (
              <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                <span>
                  Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
                </span>
                <div className="flex gap-2">
                  <button
                    disabled={pagination.page <= 1}
                    onClick={() => loadAppointments(pagination.page - 1)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40 cursor-pointer"
                  >
                    Previous
                  </button>
                  <button
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => loadAppointments(pagination.page + 1)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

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
              <div className="flex justify-between">
                <span className="text-slate-500">Doctor</span>
                <span className="font-semibold text-teal-800">
                  {formatDoctorName(
                    selectedApp.doctor?.user?.firstName,
                    selectedApp.doctor?.user?.lastName,
                    true
                  )}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Date &amp; Time</span>
                <span className="text-slate-800">
                  {new Date(selectedApp.appointmentDate).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}{" "}
                  • {formatTimeRange(selectedApp.startTime, selectedApp.endTime)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Status</span>
                <span className="font-semibold">{selectedApp.status}</span>
              </div>
              {selectedApp.reason && (
                <div>
                  <span className="text-slate-500 block mb-1">Reason</span>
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
    </AdminLayout>
  );
}
