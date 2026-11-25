"use client";

interface DashboardStatsData {
  upcomingAppointmentsCount: number;
  nextAppointmentText?: string;
  medicalRecordsCount: number;
  recordsUpdatedText?: string;
  activePrescriptionsCount: number;
  unreadNotificationsCount: number;
}

interface DashboardStatsProps {
  stats?: DashboardStatsData;
  isLoading?: boolean;
}

export default function DashboardStats({
  stats = {
    upcomingAppointmentsCount: 0,
    nextAppointmentText: "No upcoming appointment",
    medicalRecordsCount: 0,
    recordsUpdatedText: "No records yet",
    activePrescriptionsCount: 0,
    unreadNotificationsCount: 0,
  },
  isLoading = false,
}: DashboardStatsProps) {
  if (isLoading) {
    return (
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-space-md">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="bg-white rounded-2xl p-5 flex items-start justify-between border border-slate-200/80 shadow-sm animate-pulse min-h-[124px]"
          >
            <div className="flex flex-col gap-2.5 flex-1 min-w-0 pr-3">
              <div className="h-3.5 bg-slate-200 rounded w-28" />
              <div className="h-7 bg-slate-200 rounded w-12" />
              <div className="h-3.5 bg-slate-200 rounded w-36" />
            </div>
            <div className="w-12 h-12 rounded-xl bg-slate-100 shrink-0" />
          </div>
        ))}
      </section>
    );
  }

  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {/* 1. Upcoming Appointments */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 flex items-start justify-between border border-slate-200/80 shadow-sm hover:translate-y-[-2px] transition-all duration-200 min-h-[120px]">
        <div className="flex flex-col flex-1 min-w-0 pr-2 sm:pr-3">
          <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500 leading-tight">
            Upcoming Appointments
          </span>
          <span className="font-data-metric text-data-metric text-slate-900 mt-1">
            {stats.upcomingAppointmentsCount}
          </span>
          <span className="font-body-sm text-body-sm text-teal-700 font-medium mt-1 flex items-center gap-1.5 min-w-0">
            <span className="w-1.5 h-1.5 rounded-full bg-teal-500 inline-block shrink-0" />
            <span className="truncate">{stats.nextAppointmentText || "No upcoming appointment"}</span>
          </span>
        </div>
        <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-teal-50 border border-teal-200/60 flex items-center justify-center text-teal-700 shadow-sm shrink-0">
          <span className="material-symbols-outlined text-[22px] sm:text-[24px]">event_upcoming</span>
        </div>
      </div>

      {/* 2. Medical Records */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 flex items-start justify-between border border-slate-200/80 shadow-sm hover:translate-y-[-2px] transition-all duration-200 min-h-[120px]">
        <div className="flex flex-col flex-1 min-w-0 pr-2 sm:pr-3">
          <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500 leading-tight">
            Medical Records
          </span>
          <span className="font-data-metric text-data-metric text-slate-900 mt-1">
            {stats.medicalRecordsCount}
          </span>
          <span className="font-body-sm text-body-sm text-slate-600 mt-1 truncate">
            {stats.recordsUpdatedText || "Records updated in portal"}
          </span>
        </div>
        <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-center text-slate-700 shadow-sm shrink-0">
          <span className="material-symbols-outlined text-[22px] sm:text-[24px]">folder_shared</span>
        </div>
      </div>

      {/* 3. Active Prescriptions */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 flex items-start justify-between border border-slate-200/80 shadow-sm hover:translate-y-[-2px] transition-all duration-200 min-h-[120px]">
        <div className="flex flex-col flex-1 min-w-0 pr-2 sm:pr-3">
          <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500 leading-tight">
            Active Prescriptions
          </span>
          <span className="font-data-metric text-data-metric text-slate-900 mt-1">
            {stats.activePrescriptionsCount}
          </span>
          <span className="font-body-sm text-body-sm text-sky-700 mt-1 font-medium truncate">
            Available in portal
          </span>
        </div>
        <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-sky-50 border border-sky-200/60 flex items-center justify-center text-sky-700 shadow-sm shrink-0">
          <span className="material-symbols-outlined text-[22px] sm:text-[24px]">prescriptions</span>
        </div>
      </div>

      {/* 4. Notifications */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 flex items-start justify-between border border-slate-200/80 shadow-sm hover:translate-y-[-2px] transition-all duration-200 min-h-[120px]">
        <div className="flex flex-col flex-1 min-w-0 pr-2 sm:pr-3">
          <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500 leading-tight">
            Notifications
          </span>
          <span className="font-data-metric text-data-metric text-slate-900 mt-1">
            {stats.unreadNotificationsCount}
          </span>
          <span className="font-body-sm text-body-sm text-slate-600 mt-1 truncate">
            Unread updates
          </span>
        </div>
        <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-indigo-50 border border-indigo-200/60 flex items-center justify-center text-indigo-700 shadow-sm shrink-0">
          <span className="material-symbols-outlined text-[22px] sm:text-[24px]">notifications_active</span>
        </div>
      </div>
    </section>
  );
}
