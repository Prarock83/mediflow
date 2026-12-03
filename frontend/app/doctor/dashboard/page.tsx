"use client";

import { scheduleEffect } from "@/lib/schedule-effect";

import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import DoctorLayout from "@/components/doctor/DoctorLayout";
import { useAuth } from "@/lib/auth-context";
import {
  DoctorProfile,
  Appointment,
  DoctorAvailability,
  Consultation,
  Prescription,
  NotificationItem,
  fetchDoctorMe,
  fetchDoctorAppointments,
  updateDoctorAppointmentStatus,
  fetchDoctorConsultations,
  fetchDoctorAvailabilities,
  fetchPatientPrescriptions,
  fetchPatientNotifications,
} from "@/lib/api";
import { formatDoctorName, formatLocalTime, formatTimeRange } from "@/lib/format";

function isAppointmentToday(dateOrIso?: string): boolean {
  if (!dateOrIso) return false;
  const d = new Date(dateOrIso);
  if (Number.isNaN(d.getTime())) return false;
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

function formatDateDisplay(dateOrIso?: string): string {
  if (!dateOrIso) return "";
  const d = new Date(dateOrIso);
  if (Number.isNaN(d.getTime())) return dateOrIso;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getPatientInitials(firstName?: string, lastName?: string): string {
  if (firstName && lastName) {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  }
  if (firstName) {
    return firstName.substring(0, 2).toUpperCase();
  }
  return "PT";
}

function getPatientName(app: Appointment): string {
  if (app.patient?.user?.firstName || app.patient?.user?.lastName) {
    return `${app.patient.user.firstName || ""} ${app.patient.user.lastName || ""}`.trim();
  }
  return "Patient";
}

interface ToastNotice {
  id: string;
  type: "success" | "error";
  message: string;
}

export default function DoctorDashboardPage() {
  const { user } = useAuth();
  const [doctor, setDoctor] = useState<DoctorProfile | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [availabilities, setAvailabilities] = useState<DoctorAvailability[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [todayFilter, setTodayFilter] = useState<
    "ALL" | "CONFIRMED" | "PENDING" | "COMPLETED"
  >("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const [nowMs] = useState(() => Date.now());
  const toastSeq = useRef(0);

  const showToast = (type: "success" | "error", message: string) => {
    toastSeq.current += 1;
    const id = String(toastSeq.current);
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [
        docProfile,
        appsData,
        consultsData,
        prescriptionsData,
        availData,
        notifsData,
      ] = await Promise.all([
        fetchDoctorMe(),
        fetchDoctorAppointments(),
        fetchDoctorConsultations(),
        fetchPatientPrescriptions(),
        fetchDoctorAvailabilities(),
        fetchPatientNotifications(),
      ]);

      setDoctor(docProfile);
      setAppointments(appsData || []);
      setConsultations(consultsData || []);
      setPrescriptions(prescriptionsData || []);
      setAvailabilities(availData || []);
      setNotifications(notifsData || []);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "We couldn't retrieve your dashboard information right now. Please try again.";
      console.error("Failed to load doctor dashboard:", err);
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => scheduleEffect(() => {
    loadDashboardData();
  }), [loadDashboardData]);

  const handleStatusUpdate = async (
    appointmentId: string,
    newStatus: "CONFIRMED" | "CANCELLED" | "COMPLETED" | "NO_SHOW"
  ) => {
    if (actionLoadingId) return;
    setActionLoadingId(appointmentId);

    try {
      const updatedApp = await updateDoctorAppointmentStatus(appointmentId, newStatus);
      setAppointments((prev) =>
        prev.map((app) => (app.id === appointmentId ? updatedApp : app))
      );
      showToast(
        "success",
        `Appointment status updated to ${newStatus.toLowerCase().replace("_", " ")}.`
      );
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to update appointment status. Please try again.";
      showToast("error", message);
    } finally {
      setActionLoadingId(null);
    }
  };

  const todayAppointments = appointments
    .filter((app) => isAppointmentToday(app.appointmentDate || app.startTime))
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  const filteredTodayAppointments = todayAppointments.filter((app) => {
    const matchesFilter = todayFilter === "ALL" || app.status === todayFilter;
    const name = getPatientName(app).toLowerCase();
    const reason = (app.reason || "").toLowerCase();
    const query = searchQuery.toLowerCase().trim();
    const matchesSearch = !query || name.includes(query) || reason.includes(query);
    return matchesFilter && matchesSearch;
  });

  const pendingRequests = appointments
    .filter((app) => app.status === "PENDING")
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  const upcomingAppointments = appointments
    .filter(
      (app) =>
        app.status !== "CANCELLED" &&
        app.status !== "COMPLETED" &&
        app.status !== "NO_SHOW" &&
        new Date(app.startTime).getTime() >= nowMs - 24 * 60 * 60 * 1000
    )
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
    .slice(0, 5);

  const unreadNotifications = notifications.filter((n) => !n.isRead);

  const countTodayAll = todayAppointments.length;
  const countTodayConfirmed = todayAppointments.filter((a) => a.status === "CONFIRMED").length;
  const countTodayPending = todayAppointments.filter((a) => a.status === "PENDING").length;
  const countTodayCompleted = todayAppointments.filter((a) => a.status === "COMPLETED").length;

  const doctorDisplayName = doctor?.user
    ? formatDoctorName(doctor.user.firstName, doctor.user.lastName, false)
    : user?.name
      ? formatDoctorName(user.name, undefined, false)
      : "Dr. Specialist";
  const doctorGreetingName = doctorDisplayName.replace(/^Dr\.\s*/i, "").trim() || "Doctor";
  const initialsParts = doctorGreetingName.split(/\s+/).filter(Boolean);
  const doctorInitials =
    initialsParts.length >= 2
      ? `${initialsParts[0][0]}${initialsParts[1][0]}`.toUpperCase()
      : doctorGreetingName.slice(0, 2).toUpperCase();

  const todayDayOfWeek = new Date().getDay();
  const todayAvailabilities = availabilities.filter(
    (a) => a.dayOfWeek === todayDayOfWeek && a.isAvailable
  );

  return (
    <DoctorLayout
      doctor={doctor}
      unreadNotificationsCount={unreadNotifications.length}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
    >
      {/* Toast Feedback Container */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto px-4 py-3 rounded-xl shadow-lg border text-sm font-medium flex items-center gap-2 transition-all ${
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
        ))}
      </div>

      {/* ERROR STATE */}
      {error && !loading && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-8 text-center my-8 max-w-2xl mx-auto shadow-sm">
          <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4">
            <span className="material-symbols-outlined text-2xl">error_outline</span>
          </div>
          <h3 className="text-xl font-bold font-headline-sm text-slate-900 mb-2">
            Unable to load dashboard
          </h3>
          <p className="text-slate-600 text-body-md mb-6">{error}</p>
          <button
            onClick={loadDashboardData}
            className="px-6 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-label-md text-sm font-bold rounded-xl shadow-md transition-all cursor-pointer"
          >
            Try Again
          </button>
        </div>
      )}

      {/* LOADING SKELETON STATE */}
      {loading && (
        <div className="flex flex-col gap-8 animate-pulse">
          <div className="flex flex-col gap-2">
            <div className="h-9 w-72 bg-slate-200 rounded-lg" />
            <div className="h-5 w-96 bg-slate-200 rounded-lg" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="bg-white border border-slate-200/70 rounded-xl p-6 h-32 flex flex-col justify-between"
              >
                <div className="h-4 w-28 bg-slate-200 rounded" />
                <div className="h-8 w-14 bg-slate-200 rounded" />
                <div className="h-3 w-20 bg-slate-200 rounded" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 flex flex-col gap-6">
              <div className="bg-white border border-slate-200/70 rounded-xl p-6 h-80" />
              <div className="bg-white border border-slate-200/70 rounded-xl p-6 h-60" />
            </div>
            <div className="lg:col-span-4 flex flex-col gap-6">
              <div className="bg-white border border-slate-200/70 rounded-xl p-6 h-60" />
              <div className="bg-white border border-slate-200/70 rounded-xl p-6 h-48" />
            </div>
          </div>
        </div>
      )}

      {/* NORMAL DASHBOARD CONTENT */}
      {!loading && !error && (
        <div className="flex flex-col gap-8">
          {/* HEADER GREETING */}
          <div className="flex flex-wrap justify-between items-center gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold font-headline-lg text-slate-900 tracking-tight">
                Good morning, {doctorDisplayName}
              </h1>
              <p className="text-slate-500 font-body-md text-sm mt-1">
                Here&apos;s what&apos;s happening with your appointments and patients today.
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <Link
                href="/doctor/availability"
                className="inline-flex items-center gap-2 px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/80 rounded-xl text-sm font-semibold shadow-2xs transition-all"
              >
                <span className="material-symbols-outlined text-[18px] text-teal-700">
                  schedule
                </span>
                <span>Manage Availability</span>
              </Link>
              <Link
                href="/doctor/appointments"
                className="inline-flex items-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-sm font-semibold shadow-sm transition-all"
              >
                <span className="material-symbols-outlined text-[18px]">calendar_today</span>
                <span>All Appointments</span>
              </Link>
            </div>
          </div>

          {/* 4 SUMMARY METRICS CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200/70 rounded-xl p-5 shadow-2xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-slate-600 font-label-md text-sm font-semibold">
                  Today&apos;s Appointments
                </span>
                <span className="material-symbols-outlined text-teal-600 text-xl">today</span>
              </div>
              <div className="mt-3">
                <span className="text-3xl font-bold font-headline-lg text-slate-900">
                  {todayAppointments.length}
                </span>
              </div>
              <div className="mt-2 text-xs font-medium text-slate-500 flex items-center gap-1">
                <span className="text-teal-700 font-semibold">
                  {countTodayCompleted} completed
                </span>
                <span>today</span>
              </div>
            </div>

            <div className="bg-white border border-slate-200/70 rounded-xl p-5 shadow-2xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-slate-600 font-label-md text-sm font-semibold">
                  Pending Requests
                </span>
                <span className="material-symbols-outlined text-amber-600 text-xl">
                  pending_actions
                </span>
              </div>
              <div className="mt-3">
                <span className="text-3xl font-bold font-headline-lg text-slate-900">
                  {pendingRequests.length}
                </span>
              </div>
              <div className="mt-2 text-xs font-medium text-slate-500">
                {pendingRequests.length > 0 ? "Requires review" : "All caught up"}
              </div>
            </div>

            <div className="bg-white border border-slate-200/70 rounded-xl p-5 shadow-2xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-slate-600 font-label-md text-sm font-semibold">
                  Upcoming Appointments
                </span>
                <span className="material-symbols-outlined text-indigo-600 text-xl">event</span>
              </div>
              <div className="mt-3">
                <span className="text-3xl font-bold font-headline-lg text-slate-900">
                  {upcomingAppointments.length}
                </span>
              </div>
              <div className="mt-2 text-xs font-medium text-slate-500">
                {prescriptions.length} prescription{prescriptions.length === 1 ? "" : "s"} issued
              </div>
            </div>

            <div className="bg-white border border-slate-200/70 rounded-xl p-5 shadow-2xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-slate-600 font-label-md text-sm font-semibold">
                  Unread Notifications
                </span>
                <span className="material-symbols-outlined text-rose-600 text-xl">
                  notifications_active
                </span>
              </div>
              <div className="mt-3">
                <span className="text-3xl font-bold font-headline-lg text-slate-900">
                  {unreadNotifications.length}
                </span>
              </div>
              <div className="mt-2 text-xs font-medium text-slate-500">
                Active alerts &amp; updates
              </div>
            </div>
          </div>

          {/* MAIN TWO-COLUMN WORKFLOW GRID */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* LEFT COLUMN (8 cols) */}
            <div className="lg:col-span-8 flex flex-col gap-8">
              {/* Today's Appointments */}
              <section
                id="todays-schedule"
                className="bg-white border border-slate-200/70 rounded-2xl p-6 shadow-2xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-teal-600">
                        calendar_today
                      </span>
                      <h2 className="text-slate-900 font-headline-sm text-lg font-bold">
                        Today&apos;s Appointments
                      </h2>
                    </div>
                    <p className="text-slate-500 text-xs font-medium mt-0.5">
                      {new Date().toLocaleDateString("en-US", {
                        weekday: "long",
                        month: "long",
                        day: "numeric",
                        year: "numeric",
                      })}{" "}
                      • {todayAppointments.length} Scheduled
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1 bg-slate-100/80 p-1 rounded-xl text-xs font-semibold">
                    {(["ALL", "CONFIRMED", "PENDING", "COMPLETED"] as const).map((tab) => {
                      const count =
                        tab === "ALL"
                          ? countTodayAll
                          : tab === "CONFIRMED"
                            ? countTodayConfirmed
                            : tab === "PENDING"
                              ? countTodayPending
                              : countTodayCompleted;
                      const label =
                        tab === "ALL"
                          ? "All"
                          : tab.charAt(0) + tab.slice(1).toLowerCase();
                      return (
                        <button
                          key={tab}
                          onClick={() => setTodayFilter(tab)}
                          className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                            todayFilter === tab
                              ? "bg-white text-teal-700 shadow-2xs font-bold"
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          {label} ({count})
                        </button>
                      );
                    })}
                  </div>
                </div>

                {filteredTodayAppointments.length === 0 ? (
                  <div className="py-12 text-center flex flex-col items-center justify-center">
                    <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
                      <span className="material-symbols-outlined text-2xl">event_busy</span>
                    </div>
                    <h4 className="text-slate-800 font-semibold text-sm">
                      No appointments today
                    </h4>
                    <p className="text-slate-500 text-xs mt-1 max-w-sm">
                      You don&apos;t have any appointments scheduled for today matching the selected filter.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 mt-2">
                    {filteredTodayAppointments.map((app) => {
                      const patientName = getPatientName(app);
                      const initials = getPatientInitials(
                        app.patient?.user?.firstName,
                        app.patient?.user?.lastName
                      );
                      const isSubmitting = actionLoadingId === app.id;

                      return (
                        <div
                          key={app.id}
                          className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 px-3 rounded-xl transition-colors"
                        >
                          <div className="flex items-start gap-3.5">
                            <div className="w-11 h-11 rounded-full bg-teal-50 text-teal-800 font-bold font-headline-sm flex items-center justify-center shrink-0 border border-teal-200/60 text-sm">
                              {initials}
                            </div>
                            <div>
                              <div className="flex items-center gap-2.5 flex-wrap">
                                <span className="font-bold text-slate-900 text-sm">
                                  {patientName}
                                </span>
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                                  {app.status}
                                </span>
                                <span className="text-xs text-slate-500 font-medium">
                                  {formatTimeRange(app.startTime, app.endTime)}
                                </span>
                              </div>
                              {app.reason && (
                                <p className="text-slate-600 text-xs mt-1">{app.reason}</p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                            {app.status === "PENDING" && (
                              <>
                                <button
                                  disabled={isSubmitting}
                                  onClick={() => handleStatusUpdate(app.id, "CONFIRMED")}
                                  className="px-3 py-1.5 text-xs font-bold rounded-lg bg-teal-600 hover:bg-teal-700 text-white transition-all disabled:opacity-50 cursor-pointer"
                                >
                                  {isSubmitting ? "Updating..." : "Confirm"}
                                </button>
                                <button
                                  disabled={isSubmitting}
                                  onClick={() => handleStatusUpdate(app.id, "CANCELLED")}
                                  className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 hover:text-rose-600 hover:border-rose-300 hover:bg-rose-50 transition-all disabled:opacity-50 cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </>
                            )}
                            {app.status === "CONFIRMED" && (
                              <>
                                <button
                                  disabled={isSubmitting}
                                  onClick={() => handleStatusUpdate(app.id, "COMPLETED")}
                                  className="px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-all disabled:opacity-50 cursor-pointer"
                                >
                                  {isSubmitting ? "Updating..." : "Mark Completed"}
                                </button>
                                <button
                                  disabled={isSubmitting}
                                  onClick={() => handleStatusUpdate(app.id, "NO_SHOW")}
                                  className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-100 transition-all disabled:opacity-50 cursor-pointer"
                                >
                                  No Show
                                </button>
                              </>
                            )}
                            {(app.status === "COMPLETED" ||
                              app.status === "CANCELLED" ||
                              app.status === "NO_SHOW") && (
                              <span className="text-xs text-slate-400 italic px-2 py-1">
                                Resolved
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Pending Requests */}
              <section className="bg-white border-2 border-amber-300/80 rounded-2xl p-6 shadow-2xs relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-1 bg-amber-400" />
                <div className="flex items-center justify-between flex-wrap gap-2 pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-xl bg-amber-50 text-amber-700">
                      <span className="material-symbols-outlined text-xl">
                        pending_actions
                      </span>
                    </div>
                    <h3 className="text-slate-900 font-headline-sm text-base font-bold">
                      Pending Appointment Requests
                    </h3>
                  </div>
                  <span className="text-xs font-bold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-full border border-amber-200">
                    {pendingRequests.length} Requests Awaiting Review
                  </span>
                </div>

                {pendingRequests.length === 0 ? (
                  <div className="py-8 text-center flex flex-col items-center justify-center">
                    <span className="material-symbols-outlined text-slate-300 text-3xl mb-2">
                      check_circle
                    </span>
                    <h4 className="text-slate-700 font-semibold text-xs">
                      No pending requests
                    </h4>
                    <p className="text-slate-400 text-[11px] mt-0.5">
                      New appointment requests will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 mt-2">
                    {pendingRequests.map((req) => {
                      const patientName = getPatientName(req);
                      const isSubmitting = actionLoadingId === req.id;

                      return (
                        <div
                          key={req.id}
                          className="py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-slate-900 text-sm">
                                {patientName}
                              </span>
                              <span className="text-xs text-slate-500 font-medium">
                                {formatDateDisplay(req.appointmentDate || req.startTime)} at{" "}
                                {formatTimeRange(req.startTime, req.endTime)}
                              </span>
                            </div>
                            {req.reason && (
                              <p className="text-slate-600 text-xs mt-0.5">{req.reason}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-2 self-start md:self-center shrink-0">
                            <button
                              disabled={isSubmitting}
                              onClick={() => handleStatusUpdate(req.id, "CONFIRMED")}
                              className="px-3 py-1.5 text-xs font-bold rounded-lg bg-teal-600 hover:bg-teal-700 text-white transition-all disabled:opacity-50 cursor-pointer"
                            >
                              {isSubmitting ? "Updating..." : "Confirm"}
                            </button>
                            <button
                              disabled={isSubmitting}
                              onClick={() => handleStatusUpdate(req.id, "CANCELLED")}
                              className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 text-slate-600 hover:text-rose-600 hover:border-rose-300 transition-all disabled:opacity-50 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Upcoming Appointments */}
              <section className="bg-white border border-slate-200/70 rounded-2xl p-6 shadow-2xs">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <h3 className="text-slate-900 font-headline-sm text-base font-bold">
                    Upcoming Appointments
                  </h3>
                  <Link
                    href="/doctor/appointments"
                    className="text-xs text-teal-700 hover:underline font-semibold"
                  >
                    View all →
                  </Link>
                </div>

                {upcomingAppointments.length === 0 ? (
                  <div className="py-8 text-center text-slate-500 text-xs">
                    No upcoming appointments found.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs mt-2">
                      <thead>
                        <tr className="font-semibold text-slate-500 border-b border-slate-100">
                          <th className="py-2.5 px-3">Date &amp; Time</th>
                          <th className="py-2.5 px-3">Patient</th>
                          <th className="py-2.5 px-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {upcomingAppointments.map((app) => (
                          <tr key={app.id} className="hover:bg-slate-50/60">
                            <td className="py-3 px-3 font-medium">
                              {formatDateDisplay(app.appointmentDate || app.startTime)} •{" "}
                              {formatLocalTime(app.startTime)}
                            </td>
                            <td className="py-3 px-3 font-semibold text-slate-900">
                              {getPatientName(app)}
                            </td>
                            <td className="py-3 px-3">
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-teal-50 text-teal-700 border border-teal-200">
                                {app.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>

            {/* RIGHT COLUMN (4 cols) */}
            <div className="lg:col-span-4 flex flex-col gap-6">
              {/* Doctor Profile & Availability */}
              <div
                id="doctor-profile"
                className="bg-white border border-slate-200/70 rounded-2xl p-5 shadow-2xs"
              >
                <div className="flex items-center gap-3.5 pb-4 border-b border-slate-100">
                  <div className="w-14 h-14 rounded-full bg-teal-600 text-white flex items-center justify-center font-headline-sm font-bold text-lg ring-4 ring-teal-50 shadow-sm shrink-0">
                    {doctorInitials}
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-headline-sm font-bold text-slate-900 text-base truncate">
                      {doctorDisplayName}
                    </h4>
                    <p className="text-xs text-teal-700 font-semibold mt-0.5">
                      {doctor?.specialization?.name || "Medical Specialist"}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {doctor?.experienceYears
                        ? `${doctor.experienceYears} Years Experience`
                        : "Experienced Practitioner"}
                      {doctor?.consultationFee !== undefined
                        ? ` • Fee: $${doctor.consultationFee}`
                        : ""}
                    </p>
                  </div>
                </div>

                <div className="mt-4 bg-slate-50 rounded-xl p-3.5 border border-slate-200/60">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-semibold text-slate-600">
                      Today&apos;s Schedule:
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-teal-600" />
                      {todayAvailabilities.length > 0 ? "Configured" : "Not Set"}
                    </span>
                  </div>
                  {todayAvailabilities.length > 0 ? (
                    <div className="space-y-1">
                      {todayAvailabilities.map((a) => (
                        <p key={a.id} className="text-sm font-bold text-slate-900">
                          {formatTimeRange(a.startTime, a.endTime)} ({a.slotDuration} min slots)
                        </p>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 italic">
                      No availability windows configured for today.
                    </p>
                  )}
                </div>
              </div>

              {/* Quick Actions */}
              <div className="bg-white border border-slate-200/70 rounded-2xl p-5 shadow-2xs">
                <h4 className="font-headline-sm font-bold text-slate-900 text-sm mb-3">
                  Quick Actions
                </h4>
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href="/doctor/appointments"
                    className="flex flex-col items-center justify-center p-3 rounded-xl border border-slate-200/70 hover:border-teal-500 hover:bg-slate-50 transition-all text-center group"
                  >
                    <div className="w-8 h-8 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center mb-1.5">
                      <span className="material-symbols-outlined text-[18px]">
                        calendar_month
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-slate-800">Appointments</span>
                  </Link>

                  <Link
                    href="/doctor/availability"
                    className="flex flex-col items-center justify-center p-3 rounded-xl border border-slate-200/70 hover:border-teal-500 hover:bg-slate-50 transition-all text-center group"
                  >
                    <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-800 flex items-center justify-center mb-1.5">
                      <span className="material-symbols-outlined text-[18px]">schedule</span>
                    </div>
                    <span className="text-xs font-semibold text-slate-800">Availability</span>
                  </Link>

                  <Link
                    href="/doctor/consultations"
                    className="flex flex-col items-center justify-center p-3 rounded-xl border border-slate-200/70 hover:border-teal-500 hover:bg-slate-50 transition-all text-center group"
                  >
                    <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center mb-1.5">
                      <span className="material-symbols-outlined text-[18px]">
                        clinical_notes
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-slate-800">Consultations</span>
                  </Link>

                  <Link
                    href="/doctor/prescriptions"
                    className="flex flex-col items-center justify-center p-3 rounded-xl border border-slate-200/70 hover:border-teal-500 hover:bg-slate-50 transition-all text-center group"
                  >
                    <div className="w-8 h-8 rounded-full bg-teal-50 text-teal-700 flex items-center justify-center mb-1.5">
                      <span className="material-symbols-outlined text-[18px]">
                        prescriptions
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-slate-800">Prescriptions</span>
                  </Link>
                </div>
              </div>

              {/* Recent Consultations */}
              <div
                id="recent-consultations"
                className="bg-white border border-slate-200/70 rounded-2xl p-5 shadow-2xs"
              >
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <h4 className="font-headline-sm font-bold text-slate-900 text-sm">
                    Recent Consultations
                  </h4>
                  <Link
                    href="/doctor/consultations"
                    className="text-xs text-teal-700 hover:underline font-semibold"
                  >
                    View all
                  </Link>
                </div>

                {consultations.length === 0 ? (
                  <div className="py-6 text-center text-slate-400 text-xs">
                    No recent consultations
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {consultations.slice(0, 3).map((c) => {
                      const patientUser = c.appointment?.patient?.user;
                      const patientName = patientUser
                        ? `${patientUser.firstName} ${patientUser.lastName}`
                        : "Patient";

                      return (
                        <div key={c.id} className="py-3">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-xs text-slate-900">
                              {patientName}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              {formatDateDisplay(c.createdAt)}
                            </span>
                          </div>
                          {c.diagnosis && (
                            <p className="text-xs text-slate-600 mt-1 font-medium">
                              Diagnosis: {c.diagnosis}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Recent Notifications */}
              <div className="bg-white border border-slate-200/70 rounded-2xl p-5 shadow-2xs">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <h4 className="font-headline-sm font-bold text-slate-900 text-sm">
                      Recent Notifications
                    </h4>
                    {unreadNotifications.length > 0 && (
                      <span className="bg-rose-100 text-rose-800 text-[11px] font-bold px-2 py-0.5 rounded-full">
                        {unreadNotifications.length} Unread
                      </span>
                    )}
                  </div>
                  <Link
                    href="/doctor/notifications"
                    className="text-xs text-teal-700 hover:underline font-semibold"
                  >
                    View all
                  </Link>
                </div>

                {notifications.length === 0 ? (
                  <div className="py-6 text-center text-slate-400 text-xs">
                    You&apos;re all caught up
                  </div>
                ) : (
                  <div className="space-y-2.5 mt-3">
                    {notifications.slice(0, 4).map((n) => (
                      <div
                        key={n.id}
                        className={`p-2.5 rounded-xl border-l-4 text-xs ${
                          !n.isRead
                            ? "bg-slate-50 border-teal-600 font-medium"
                            : "bg-white border-slate-200 text-slate-600"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-0.5">
                          <span className="font-bold text-slate-900">{n.title}</span>
                          <span className="text-[10px] text-slate-400">
                            {formatDateDisplay(n.createdAt)}
                          </span>
                        </div>
                        <p className="text-slate-600 text-[11px]">{n.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </DoctorLayout>
  );
}
