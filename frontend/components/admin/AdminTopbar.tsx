"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth-context";

interface AdminTopbarProps {
  onToggleMobileSidebar?: () => void;
  searchQuery?: string;
  onSearchChange?: (val: string) => void;
  searchPlaceholder?: string;
}

export default function AdminTopbar({
  onToggleMobileSidebar,
  searchQuery = "",
  onSearchChange,
  searchPlaceholder = "Search...",
}: AdminTopbarProps) {
  const { user } = useAuth();
  const displayName = user?.name || "System Admin";
  const parts = displayName.trim().split(/\s+/).filter(Boolean);
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : displayName.slice(0, 2).toUpperCase() || "AD";

  return (
    <header className="fixed top-0 left-0 lg:left-64 right-0 h-16 bg-white/75 backdrop-blur-xl border-b border-slate-200/70 shadow-[0_4px_20px_rgba(15,23,42,0.03)] z-40 flex items-center justify-between px-3 sm:px-6">
      <div className="flex items-center gap-2 sm:gap-space-sm min-w-0">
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
          Admin Control Center
        </span>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 md:gap-4 shrink-0">
        {onSearchChange && (
          <div className="relative hidden sm:flex items-center">
            <span className="material-symbols-outlined absolute left-3 text-slate-400 text-[18px] pointer-events-none">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-44 md:w-64 pl-9 pr-4 py-1.5 bg-white/80 backdrop-blur-md text-on-surface placeholder:text-slate-400 font-body-sm text-body-sm rounded-xl border border-slate-200/80 shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500/40 focus:bg-white transition-all"
              placeholder={searchPlaceholder}
            />
          </div>
        )}

        <Link
          href="/admin/audit-logs"
          className="p-2 text-slate-600 hover:text-slate-900 rounded-xl bg-white/80 hover:bg-white border border-slate-200/70 shadow-sm transition-all flex items-center justify-center shrink-0 w-9 h-9"
          title="Audit Logs"
          aria-label="View Audit Logs"
        >
          <span className="material-symbols-outlined text-[20px] w-5 h-5 flex items-center justify-center">
            receipt_long
          </span>
        </Link>

        <Link
          href="/admin/profile"
          className="flex items-center gap-2.5 p-1 sm:px-2.5 sm:py-1.5 rounded-xl hover:bg-white/80 border border-transparent hover:border-slate-200/70 transition-all shrink-0 cursor-pointer"
        >
          <div className="w-8 h-8 rounded-full bg-teal-700 text-white font-bold font-headline-sm flex items-center justify-center text-xs shadow-sm ring-2 ring-teal-500/20 shrink-0">
            {initials}
          </div>
          <div className="hidden md:flex flex-col text-left">
            <span className="font-label-md text-label-md text-slate-900 font-semibold leading-tight">
              {displayName}
            </span>
            <span className="font-body-sm text-[11px] text-teal-700 font-medium leading-tight">
              Administrator
            </span>
          </div>
        </Link>
      </div>
    </header>
  );
}
