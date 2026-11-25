"use client";

import { useState } from "react";
import Link from "next/link";
import { getAuthenticatedUser } from "@/lib/auth";

interface PatientTopbarProps {
  onToggleMobileSidebar?: () => void;
  unreadNotificationsCount?: number;
}

export default function PatientTopbar({
  onToggleMobileSidebar,
  unreadNotificationsCount = 2,
}: PatientTopbarProps) {
  const user = getAuthenticatedUser();
  const [searchQuery, setSearchQuery] = useState("");
  const [avatarError, setAvatarError] = useState(false);

  return (
    <header className="fixed top-0 left-0 lg:left-64 right-0 h-16 bg-white/75 backdrop-blur-xl border-b border-slate-200/70 shadow-[0_4px_20px_rgba(15,23,42,0.03)] z-40 flex items-center justify-between px-3 sm:px-6">
      <div className="flex items-center gap-2 sm:gap-space-sm min-w-0">
        {/* Mobile Sidebar Toggle Button */}
        <button
          onClick={onToggleMobileSidebar}
          className="lg:hidden p-1.5 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors mr-0.5 shrink-0"
          aria-label="Toggle Navigation Menu"
        >
          <span className="material-symbols-outlined text-[24px] w-6 h-6 flex items-center justify-center">
            menu
          </span>
        </button>

        <div className="w-2.5 h-2.5 rounded-full bg-teal-500 shadow-[0_0_8px_rgba(13,148,136,0.6)] animate-pulse shrink-0" />
        <span className="font-label-sm text-label-sm text-slate-600 tracking-wider font-semibold uppercase truncate">
          Patient Portal
        </span>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 md:gap-4 shrink-0">
        {/* Search input */}
        <div className="relative hidden sm:flex items-center">
          <span className="material-symbols-outlined absolute left-3 text-slate-400 text-[18px] pointer-events-none">
            search
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-40 md:w-56 lg:w-64 pl-9 pr-11 py-1.5 bg-white/80 backdrop-blur-md text-on-surface placeholder:text-slate-400 font-body-sm text-body-sm rounded-xl border border-slate-200/80 shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500/40 focus:bg-white transition-all"
            placeholder="Search doctors, records..."
          />
          <kbd className="absolute right-2 px-1.5 py-0.5 text-[10px] font-label-sm bg-slate-100 border border-slate-200 text-slate-500 rounded-md shadow-sm pointer-events-none">
            ⌘K
          </kbd>
        </div>

        {/* Notifications Icon Link */}
        <Link
          href="/notifications"
          className="relative p-2 text-slate-600 hover:text-slate-900 rounded-xl bg-white/80 hover:bg-white border border-slate-200/70 shadow-sm transition-all flex items-center justify-center shrink-0 w-9 h-9"
          aria-label="View Notifications"
        >
          <span className="material-symbols-outlined text-[20px] w-5 h-5 flex items-center justify-center">
            notifications
          </span>
          {unreadNotificationsCount > 0 && (
            <span className="absolute -top-1 -right-1 flex items-center justify-center min-w-[18px] h-[18px] px-1 bg-teal-600 text-white font-label-sm text-[10px] font-bold rounded-full shadow-sm ring-2 ring-white">
              {unreadNotificationsCount}
            </span>
          )}
        </Link>

        {/* Profile Info Area */}
        <Link
          href="/profile"
          className="flex items-center gap-2.5 p-1 sm:px-2.5 sm:py-1.5 rounded-xl hover:bg-white/80 border border-transparent hover:border-slate-200/70 transition-all shrink-0 cursor-pointer"
        >
          {avatarError || !user.avatarUrl ? (
            <div className="w-8 h-8 rounded-full bg-teal-100 border border-teal-200/80 text-teal-800 flex items-center justify-center font-bold text-xs ring-2 ring-teal-500/30 shadow-sm shrink-0">
              {user.firstName ? user.firstName[0] : "P"}
              {user.lastName ? user.lastName[0] : ""}
            </div>
          ) : (
            <img
              alt={`${user.firstName} ${user.lastName}`}
              className="w-8 h-8 rounded-full object-cover ring-2 ring-teal-500/30 shadow-sm shrink-0"
              src={user.avatarUrl}
              onError={() => setAvatarError(true)}
            />
          )}
          <div className="hidden md:flex flex-col text-left">
            <span className="font-label-md text-label-md text-slate-900 font-semibold leading-tight">
              {user.firstName} {user.lastName}
            </span>
            <span className="font-body-sm text-body-sm text-slate-500 leading-tight">
              Patient #{user.patientIdNumber || "MV-8921"}
            </span>
          </div>
          <span className="material-symbols-outlined text-slate-400 text-[18px] shrink-0">
            expand_more
          </span>
        </Link>
      </div>
    </header>
  );
}
