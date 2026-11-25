"use client";

import { DoctorProfile } from "@/lib/api";

interface DoctorTopbarProps {
  doctor: DoctorProfile | null;
  unreadNotificationsCount?: number;
  onToggleMobileSidebar?: () => void;
  searchQuery?: string;
  onSearchChange?: (val: string) => void;
}

export default function DoctorTopbar({
  doctor,
  unreadNotificationsCount = 0,
  onToggleMobileSidebar,
  searchQuery = "",
  onSearchChange,
}: DoctorTopbarProps) {
  // Generate real doctor initials
  let initials = "DR";
  if (doctor?.user?.firstName && doctor?.user?.lastName) {
    initials = `${doctor.user.firstName.charAt(0)}${doctor.user.lastName.charAt(0)}`.toUpperCase();
  } else if (doctor?.user?.firstName) {
    initials = doctor.user.firstName.substring(0, 2).toUpperCase();
  }

  const doctorName = doctor?.user
    ? `Dr. ${doctor.user.firstName} ${doctor.user.lastName}`
    : "Doctor Portal";

  return (
    <header className="fixed top-0 left-0 lg:left-64 right-0 h-16 bg-white/60 backdrop-blur-xl border-b border-white/80 shadow-[0_4px_20px_rgba(15,23,42,0.03)] z-40 flex items-center justify-between px-space-lg">
      <div className="flex items-center gap-space-sm">
        {/* Mobile Sidebar Toggle Button */}
        <button
          onClick={onToggleMobileSidebar}
          className="lg:hidden p-1.5 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-white/60 transition-colors mr-1"
          aria-label="Toggle Navigation Menu"
        >
          <span className="material-symbols-outlined text-[24px]">menu</span>
        </button>

        <div className="w-2.5 h-2.5 rounded-full bg-teal-500 shadow-[0_0_8px_rgba(13,148,136,0.6)] animate-pulse" />
        <span className="font-label-sm text-label-sm text-slate-700 tracking-wider font-bold uppercase">
          Clinical Portal
        </span>
      </div>

      <div className="flex items-center gap-space-md">
        {/* Search Input Shell */}
        <div className="relative hidden sm:flex items-center">
          <span className="material-symbols-outlined absolute left-3 text-slate-400 text-[18px]">
            search
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
            className="w-48 md:w-64 pl-9 pr-4 py-1.5 bg-white/70 backdrop-blur-md text-on-surface placeholder:text-slate-400 font-body-sm text-body-sm rounded-xl border border-white/90 shadow-inner focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:bg-white transition-all"
            placeholder="Filter appointments..."
          />
        </div>

        {/* Notifications Icon (Display count) */}
        <div
          className="relative p-2 text-slate-600 rounded-xl bg-white/60 border border-white/90 shadow-sm backdrop-blur-sm"
          title="Notifications"
        >
          <span className="material-symbols-outlined text-[20px]">notifications</span>
          {unreadNotificationsCount > 0 && (
            <span className="absolute -top-1 -right-1 flex items-center justify-center w-4 h-4 bg-teal-600 text-white font-label-sm text-[10px] rounded-full shadow-sm ring-2 ring-white">
              {unreadNotificationsCount}
            </span>
          )}
        </div>

        {/* Doctor Identity Profile Pill */}
        <div className="flex items-center gap-space-sm pl-2 py-1 px-2.5 rounded-xl bg-white/60 border border-white/80 shadow-sm">
          <div className="w-8 h-8 rounded-full bg-teal-600 text-white font-bold font-headline-sm flex items-center justify-center text-xs shadow-sm ring-2 ring-teal-500/20">
            {initials}
          </div>
          <div className="hidden md:flex flex-col text-left">
            <span className="font-label-md text-label-md text-slate-900 font-bold leading-tight">
              {doctorName}
            </span>
            <span className="font-body-sm text-[11px] text-teal-700 font-medium leading-tight">
              {doctor?.specialization?.name || "Medical Specialist"}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
