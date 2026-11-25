"use client";

import { useEffect, useState, useCallback } from "react";
import DoctorLayout from "@/components/doctor/DoctorLayout";
import {
  DoctorProfile,
  Appointment,
  DoctorAvailability,
  Consultation,
  NotificationItem,
  fetchDoctorMe,
  fetchDoctorAppointments,
  updateDoctorAppointmentStatus,
  fetchDoctorConsultations,
  fetchDoctorAvailabilities,
  fetchNotifications,
} from "@/lib/api";

// Date & Time Utility Helpers
function isAppointmentToday(dateOrIso?: string): boolean {
  if (!dateOrIso) return false;
  const d = new Date(dateOrIso);
  const now = new Date();
  return (
    d.getUTCFullYear() === now.getUTCFullYear() &&
    d.getUTCMonth() === now.getUTCMonth() &&
    d.getUTCDate() === now.getUTCDate()
  );
}

function formatTimeDisplay(isoString?: string): string {
  if (!isoString) return "";
  const date = new Date(isoString);
  let hours = date.getUTCHours();
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  return `${hours}:${minutes} ${ampm}`;
}

function formatTimeRange(startIso?: string, endIso?: string): string {
  if (!startIso) return "";
  const startStr = formatTimeDisplay(startIso);
  const endStr = endIso ? formatTimeDisplay(endIso) : "";
  return endStr ? `${startStr} – ${endStr}` : startStr;
}

function formatDateDisplay(dateOrIso?: string): string {
  if (!dateOrIso) return "";
  const d = new Date(dateOrIso);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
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
  if (app.patient?.user?.firstName && app.patient?.user?.lastName) {
    return `${app.patient.user.firstName} ${app.patient.user.lastName}`;
  }
  return "Patient";
}

interface ToastNotice {
  id: string;
  type: "success" | "error";
  message: string;
}

export default function DoctorDashboardPage() {
  const [doctor, setDoctor] = useState<DoctorProfile | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [availabilities, setAvailabilities] = useState<DoctorAvailability[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Today Filter state: "ALL" | "CONFIRMED" | "PENDING" | "COMPLETED"
  const [todayFilter, setTodayFilter] = useState<"ALL" | "CONFIRMED" | "PENDING" | "COMPLETED">("ALL");

  // Search filter query
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Action status loading tracker: appointment ID currently submitting
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  // Toast notification state
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const showToast = (type: "success" | "error", message: string) => {
    const id = Date.now().toString();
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
        availData,
        notifsData,
      ] = await Promise.all([
        fetchDoctorMe().catch((err) => {
          console.warn("fetchDoctorMe warning:", err);
          return null;
        }),
        fetchDoctorAppointments().catch((err) => {
          console.warn("fetchDoctorAppointments warning:", err);
          return [] as Appointment[];
        }),
        fetchDoctorConsultations().catch((err) => {
          console.warn("fetchDoctorConsultations warning:", err);
          return [] as Consultation[];
        }),
        fetchDoctorAvailabilities().catch((err) => {
          console.warn("fetchDoctorAvailabilities warning:", err);
          return [] as DoctorAvailability[];
        }),
        fetchNotifications().catch((err) => {
          console.warn("fetchNotifications warning:", err);
          return [] as NotificationItem[];
        }),
      ]);

      if (!docProfile) {
        throw new Error("Unable to retrieve authenticated doctor profile.");
      }

      setDoctor(docProfile);
      setAppointments(appsData || []);
      setConsultations(consultsData || []);
      setAvailabilities(availData || []);
      setNotifications(notifsData || []);
    } catch (err: any) {
      console.error("Failed to load doctor dashboard:", err);
      setError(
        err?.message ||
          "We couldn't retrieve your dashboard information right now. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  // Handle appointment status updates (Confirm / Cancel / Complete / No-Show)
  const handleStatusUpdate = async (
    appointmentId: string,
    newStatus: "CONFIRMED" | "CANCELLED" | "COMPLETED" | "NO_SHOW"
  ) => {
    if (actionLoadingId) return; // Prevent duplicate concurrent submissions
    setActionLoadingId(appointmentId);

    try {
      const updatedApp = await updateDoctorAppointmentStatus(appointmentId, newStatus);

      // Update state locally upon backend response
      setAppointments((prev) =>
        prev.map((app) => (app.id === appointmentId ? updatedApp : app))
      );

      showToast(
        "success",
        `Appointment status successfully updated to ${newStatus.toLowerCase()}.`
      );
    } catch (err: any) {
      console.error("Status update error:", err);
      showToast(
        "error",
        err?.message || "Failed to update appointment status. Please try again."
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  // Derived Dynamic Data & Calculations
  const todayAppointments = appointments
    .filter((app) => isAppointmentToday(app.appointmentDate || app.startTime))
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  // Filter today appointments based on filter tab & search query
  const filteredTodayAppointments = todayAppointments.filter((app) => {
    const matchesFilter =
      todayFilter === "ALL" || app.status === todayFilter;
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
        new Date(app.startTime).getTime() >= Date.now() - 24 * 60 * 60 * 1000
    )
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
    .slice(0, 5);

  const unreadNotifications = notifications.filter((n) => !n.isRead);

  // Today Filter Counts
  const countTodayAll = todayAppointments.length;
  const countTodayConfirmed = todayAppointments.filter((a) => a.status === "CONFIRMED").length;
  const countTodayPending = todayAppointments.filter((a) => a.status === "PENDING").length;
  const countTodayCompleted = todayAppointments.filter((a) => a.status === "COMPLETED").length;

  // Real Doctor Initials & Name
  let doctorInitials = "DR";
  if (doctor?.user?.firstName && doctor?.user?.lastName) {
    doctorInitials = `${doctor.user.firstName.charAt(0)}${doctor.user.lastName.charAt(0)}`.toUpperCase();
  } else if (doctor?.user?.firstName) {
    doctorInitials = doctor.user.firstName.substring(0, 2).toUpperCase();
  }

  const doctorFirstName = doctor?.user?.firstName || "Doctor";
  const doctorFullName = doctor?.user
    ? `Dr. ${doctor.user.firstName} ${doctor.user.lastName}`
    : "Doctor";

  // Real availability for today
  const todayDayOfWeek = new Date().getUTCDay();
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
            className={`pointer-events-auto px-4 py-3 rounded-xl shadow-lg border text-sm font-medium flex items-center gap-2 transition-all animate-in fade-in slide-in-from-bottom-2 ${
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

      {/* DASHBOARD LEVEL ERROR STATE */}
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
            className="px-6 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-label-md text-sm font-bold rounded-xl shadow-md transition-all"
          >
            Try Again
          </button>
        </div>
      )}

      {/* LOADING SKELETON STATE */}
      {loading && (
        <div className="flex flex-col gap-8 animate-pulse">
          {/* Header Skeleton */}
          <div className="flex flex-col gap-2">
            <div className="h-9 w-72 bg-slate-200 rounded-lg"></div>
            <div className="h-5 w-96 bg-slate-200 rounded-lg"></div>
          </div>

          {/* Metrics Grid Skeleton */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="bg-white border border-slate-200/70 rounded-xl p-6 h-32 flex flex-col justify-between"
              >
                <div className="h-4 w-28 bg-slate-200 rounded"></div>
                <div className="h-8 w-14 bg-slate-200 rounded"></div>
                <div className="h-3 w-20 bg-slate-200 rounded"></div>
              </div>
            ))}
          </div>

          {/* Workflow Columns Skeleton */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 flex flex-col gap-6">
              <div className="bg-white border border-slate-200/70 rounded-xl p-6 h-80"></div>
              <div className="bg-white border border-slate-200/70 rounded-xl p-6 h-60"></div>
            </div>
            <div className="lg:col-span-4 flex flex-col gap-6">
              <div className="bg-white border border-slate-200/70 rounded-xl p-6 h-60"></div>
              <div className="bg-white border border-slate-200/70 rounded-xl p-6 h-48"></div>
            </div>
          </div>
        </div>
      )}

      {/* NORMAL DASHBOARD CONTENT (WHEN LOADED & NO ERROR) */}
      {!loading && !error && (
        <div className="flex flex-col gap-8">
          {/* HEADER GREETING */}
          <div className="flex flex-wrap justify-between items-start gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold font-headline-lg text-slate-900 tracking-tight">
                Good morning, Dr. {doctorFirstName}
              </h1>
              <p className="text-slate-500 font-body-md text-sm mt-1">
                Here&apos;s what&apos;s happening with your appointments and patients today.
              </p>
            </div>
          </div>

          {/* 4 SUMMARY METRICS CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Today's Appointments */}
            <div className="bg-white border border-slate-200/70 rounded-xl p-5 shadow-xs flex flex-col justify-between hover:shadow-sm transition-shadow">
              <div className="flex items-center justify-between">
                <span className="text-slate-600 font-label-md text-sm font-semibold">
                  Today&apos;s Appointments
                </span>
                <span className="material-symbols-outlined text-teal-600 text-xl">
                  today
                </span>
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

            {/* Card 2: Pending Requests */}
            <div className="bg-white border border-slate-200/70 rounded-xl p-5 shadow-xs flex flex-col justify-between hover:shadow-sm transition-shadow">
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

            {/* Card 3: Upcoming Appointments */}
            <div className="bg-white border border-slate-200/70 rounded-xl p-5 shadow-xs flex flex-col justify-between hover:shadow-sm transition-shadow">
              <div className="flex items-center justify-between">
                <span className="text-slate-600 font-label-md text-sm font-semibold">
                  Upcoming Appointments
                </span>
                <span className="material-symbols-outlined text-indigo-600 text-xl">
                  event
                </span>
              </div>
              <div className="mt-3">
                <span className="text-3xl font-bold font-headline-lg text-slate-900">
                  {upcomingAppointments.length}
                </span>
              </div>
              <div className="mt-2 text-xs font-medium text-slate-500">
                Scheduled future visits
              </div>
            </div>

            {/* Card 4: Unread Notifications */}
            <div className="bg-white border border-slate-200/70 rounded-xl p-5 shadow-xs flex flex-col justify-between hover:shadow-sm transition-shadow">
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
                Active alerts & updates
              </div>
            </div>
          </div>

          {/* MAIN TWO-COLUMN WORKFLOW GRID */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* LEFT COLUMN (8 cols): Primary Clinical Workflow */}
            <div className="lg:col-span-8 flex flex-col gap-8">
              {/* SECTION A: Today's Appointments */}
              <section
                id="todays-schedule"
                className="bg-white border border-slate-200/70 rounded-2xl p-6 shadow-xs"
              >
                {/* Header & Filters */}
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

                  {/* Dynamic Filter Tabs */}
                  <div className="flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl text-xs font-semibold">
                    <button
                      onClick={() => setTodayFilter("ALL")}
                      className={`px-3 py-1.5 rounded-lg transition-all ${
                        todayFilter === "ALL"
                          ? "bg-white text-teal-700 shadow-xs font-bold"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      All ({countTodayAll})
                    </button>
                    <button
                      onClick={() => setTodayFilter("CONFIRMED")}
                      className={`px-3 py-1.5 rounded-lg transition-all ${
                        todayFilter === "CONFIRMED"
                          ? "bg-white text-teal-700 shadow-xs font-bold"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Confirmed ({countTodayConfirmed})
                    </button>
                    <button
                      onClick={() => setTodayFilter("PENDING")}
                      className={`px-3 py-1.5 rounded-lg transition-all ${
                        todayFilter === "PENDING"
                          ? "bg-white text-teal-700 shadow-xs font-bold"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Pending ({countTodayPending})
                    </button>
                    <button
                      onClick={() => setTodayFilter("COMPLETED")}
                      className={`px-3 py-1.5 rounded-lg transition-all ${
                        todayFilter === "COMPLETED"
                          ? "bg-white text-teal-700 shadow-xs font-bold"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Completed ({countTodayCompleted})
                    </button>
                  </div>
                </div>

                {/* Appointments List / Empty State */}
                {filteredTodayAppointments.length === 0 ? (
                  <div className="py-12 text-center flex flex-col items-center justify-center">
                    <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
                      <span className="material-symbols-outlined text-2xl">
                        event_busy
                      </span>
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
                            {/* Initials Avatar Circle */}
                            <div className="w-11 h-11 rounded-full bg-teal-50 text-teal-800 font-bold font-headline-sm flex items-center justify-center shrink-0 border border-teal-200/60 text-sm shadow-2xs">
                              {initials}
                            </div>
                            <div>
                              <div className="flex items-center gap-2.5 flex-wrap">
                                <span className="font-bold text-slate-900 text-sm">
                                  {patientName}
                                </span>

                                {/* Real Status Badge */}
                                {app.status === "CONFIRMED" && (
                                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200">
                                    CONFIRMED
                                  </span>
                                )}
                                {app.status === "PENDING" && (
                                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                                    PENDING
                                  </span>
                                )}
                                {app.status === "COMPLETED" && (
                                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    COMPLETED
                                  </span>
                                )}
                                {app.status === "CANCELLED" && (
                                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                                    CANCELLED
                                  </span>
                                )}
                                {app.status === "NO_SHOW" && (
                                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                                    NO_SHOW
                                  </span>
                                )}

                                <span className="text-xs text-slate-500 font-medium">
                                  {formatTimeRange(app.startTime, app.endTime)}
                                </span>
                              </div>
                              {app.reason && (
                                <p className="text-slate-600 text-xs mt-1">
                                  {app.reason}
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Actions based strictly on backend allowed status transitions */}
                          <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                            {app.status === "PENDING" && (
                              <>
                                <button
                                  disabled={isSubmitting}
                                  onClick={() => handleStatusUpdate(app.id, "CONFIRMED")}
                                  className="px-3 py-1.5 text-xs font-bold rounded-lg bg-teal-600 hover:bg-teal-700 text-white shadow-2xs transition-all disabled:opacity-50 flex items-center gap-1"
                                >
                                  {isSubmitting ? "Updating..." : "Confirm"}
                                </button>
                                <button
                                  disabled={isSubmitting}
                                  onClick={() => handleStatusUpdate(app.id, "CANCELLED")}
                                  className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 hover:text-rose-600 hover:border-rose-300 hover:bg-rose-50 transition-all disabled:opacity-50"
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
                                  className="px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs transition-all disabled:opacity-50"
                                >
                                  {isSubmitting ? "Updating..." : "Mark Completed"}
                                </button>
                                <button
                                  disabled={isSubmitting}
                                  onClick={() => handleStatusUpdate(app.id, "NO_SHOW")}
                                  className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-100 transition-all disabled:opacity-50"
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

              {/* SECTION B: Dedicated Pending Requests Box */}
              <section className="bg-white border-2 border-amber-300/80 rounded-2xl p-6 shadow-xs relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-1 bg-amber-400"></div>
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
                              <p className="text-slate-600 text-xs mt-0.5">
                                {req.reason}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2 self-start md:self-center shrink-0">
                            <button
                              disabled={isSubmitting}
                              onClick={() => handleStatusUpdate(req.id, "CONFIRMED")}
                              className="px-3 py-1.5 text-xs font-bold rounded-lg bg-teal-600 hover:bg-teal-700 text-white shadow-2xs transition-all disabled:opacity-50"
                            >
                              {isSubmitting ? "Updating..." : "Confirm"}
                            </button>
                            <button
                              disabled={isSubmitting}
                              onClick={() => handleStatusUpdate(req.id, "CANCELLED")}
                              className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 text-slate-600 hover:text-rose-600 hover:border-rose-300 transition-all disabled:opacity-50"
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

              {/* SECTION C: Upcoming Appointments */}
              <section className="bg-white border border-slate-200/70 rounded-2xl p-6 shadow-xs">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <h3 className="text-slate-900 font-headline-sm text-base font-bold">
                    Upcoming Appointments
                  </h3>
                  <span className="text-xs text-slate-500 font-medium">
                    Scheduled future clinical sessions
                  </span>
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
                          <th className="py-2.5 px-3">Date & Time</th>
                          <th className="py-2.5 px-3">Patient</th>
                          <th className="py-2.5 px-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {upcomingAppointments.map((app) => (
                          <tr key={app.id} className="hover:bg-slate-50/60">
                            <td className="py-3 px-3 font-medium">
                              {formatDateDisplay(app.appointmentDate || app.startTime)} •{" "}
                              {formatTimeDisplay(app.startTime)}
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

            {/* RIGHT COLUMN (4 cols): Clinician Context & Quick Actions */}
            <div className="lg:col-span-4 flex flex-col gap-6">
              {/* CARD A: Doctor Profile & Availability */}
              <div
                id="doctor-profile"
                className="bg-white border border-slate-200/70 rounded-2xl p-5 shadow-xs"
              >
                <div className="flex items-center gap-3.5 pb-4 border-b border-slate-100">
                  <div className="w-14 h-14 rounded-full bg-teal-600 text-white flex items-center justify-center font-headline-sm font-bold text-lg ring-4 ring-teal-50 shadow-sm shrink-0">
                    {doctorInitials}
                  </div>
                  <div>
                    <h4 className="font-headline-sm font-bold text-slate-900 text-base">
                      {doctorFullName}
                    </h4>
                    <p className="text-xs text-teal-700 font-semibold mt-0.5">
                      {doctor?.specialization?.name || "Medical Specialist"}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {doctor?.experienceYears ? `${doctor.experienceYears} Years Experience` : "Experienced Practitioner"}
                      {doctor?.consultationFee ? ` • Fee: ₹${doctor.consultationFee}` : ""}
                    </p>
                  </div>
                </div>

                {/* Availability Summary */}
                <div className="mt-4 bg-slate-50 rounded-xl p-3.5 border border-slate-200/60">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-semibold text-slate-600">Today&apos;s Schedule:</span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-teal-600 animate-pulse"></span>
                      Configured
                    </span>
                  </div>
                  {todayAvailabilities.length > 0 ? (
                    <div className="space-y-1">
                      {todayAvailabilities.map((a) => (
                        <p key={a.id} className="text-sm font-bold text-slate-900">
                          {a.startTime} – {a.endTime} ({a.slotDuration} min slots)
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

              {/* CARD B: Quick Actions Grid */}
              <div className="bg-white border border-slate-200/70 rounded-2xl p-5 shadow-xs">
                <h4 className="font-headline-sm font-bold text-slate-900 text-sm mb-3">
                  Quick Actions
                </h4>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    onClick={() => {
                      const el = document.getElementById("todays-schedule");
                      el?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="flex flex-col items-center justify-center p-3 rounded-xl border border-slate-200/70 hover:border-teal-500 hover:bg-slate-50 transition-all text-center group cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center mb-1.5 group-hover:scale-105 transition-transform">
                      <span className="material-symbols-outlined text-[18px]">
                        calendar_month
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-slate-800">
                      Today&apos;s Schedule
                    </span>
                  </button>

                  <button
                    onClick={() => {
                      const el = document.getElementById("doctor-profile");
                      el?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="flex flex-col items-center justify-center p-3 rounded-xl border border-slate-200/70 hover:border-teal-500 hover:bg-slate-50 transition-all text-center group cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-800 flex items-center justify-center mb-1.5 group-hover:scale-105 transition-transform">
                      <span className="material-symbols-outlined text-[18px]">
                        schedule
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-slate-800">
                      Manage Availability
                    </span>
                  </button>

                  <button
                    onClick={() => {
                      const el = document.getElementById("recent-consultations");
                      el?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="flex flex-col items-center justify-center p-3 rounded-xl border border-slate-200/70 hover:border-teal-500 hover:bg-slate-50 transition-all text-center group cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center mb-1.5 group-hover:scale-105 transition-transform">
                      <span className="material-symbols-outlined text-[18px]">
                        clinical_notes
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-slate-800">
                      Consultations
                    </span>
                  </button>

                  <button
                    onClick={() => showToast("success", "Prescriptions module active.")}
                    className="flex flex-col items-center justify-center p-3 rounded-xl border border-slate-200/70 hover:border-teal-500 hover:bg-slate-50 transition-all text-center group cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-full bg-teal-50 text-teal-700 flex items-center justify-center mb-1.5 group-hover:scale-105 transition-transform">
                      <span className="material-symbols-outlined text-[18px]">
                        prescriptions
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-slate-800">
                      Prescriptions
                    </span>
                  </button>
                </div>
              </div>

              {/* CARD C: Recent Consultations */}
              <div
                id="recent-consultations"
                className="bg-white border border-slate-200/70 rounded-2xl p-5 shadow-xs"
              >
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <h4 className="font-headline-sm font-bold text-slate-900 text-sm">
                    Recent Consultations
                  </h4>
                  <span className="material-symbols-outlined text-slate-400 text-base">
                    history
                  </span>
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
                          {c.notes && (
                            <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                              {c.notes}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* CARD D: Recent Notifications Preview */}
              <div className="bg-white border border-slate-200/70 rounded-2xl p-5 shadow-xs">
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
                  <span className="material-symbols-outlined text-slate-400 text-base">
                    notifications
                  </span>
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
