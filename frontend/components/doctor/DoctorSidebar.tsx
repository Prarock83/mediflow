"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

interface DoctorSidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

interface NavItem {
  label: string;
  href?: string;
  icon: string;
}

export default function DoctorSidebar({ isOpen = false, onClose }: DoctorSidebarProps) {
  const pathname = usePathname();

  const navItems: NavItem[] = [
    { label: "Dashboard", href: "/doctor/dashboard", icon: "grid_view" },
    { label: "Appointments", icon: "calendar_today" },
    { label: "Patients", icon: "groups" },
    { label: "Consultations", icon: "clinical_notes" },
    { label: "Prescriptions", icon: "prescriptions" },
    { label: "Medical Records", icon: "folder_shared" },
    { label: "Availability", icon: "schedule" },
    { label: "Notifications", icon: "notifications" },
    { label: "Profile", icon: "account_circle" },
    { label: "Settings", icon: "settings" },
  ];

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed left-0 top-0 h-full w-64 bg-white/65 backdrop-blur-xl border-r border-white/80 shadow-[4px_0_24px_rgba(15,23,42,0.03)] z-50 flex flex-col justify-between pt-space-lg pb-space-lg transition-transform duration-300 ${
          isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="flex flex-col">
          {/* Logo & Brand Header */}
          <div className="px-5 mb-7 flex items-center justify-between">
            <Link href="/doctor/dashboard" className="flex items-center gap-3 group">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-teal-700 via-teal-600 to-teal-500 flex items-center justify-center text-white shadow-md shadow-teal-700/20 group-hover:scale-105 transition-transform shrink-0">
                <svg
                  className="w-5 h-5 text-white"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 4v16m-8-8h16" />
                </svg>
              </div>
              <div className="flex flex-col">
                <div className="flex items-center text-xl font-bold font-headline-md tracking-tight leading-none">
                  <span className="text-slate-900">Medi</span>
                  <span className="text-teal-600">Flow</span>
                </div>
                <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mt-1">
                  Doctor Portal
                </span>
              </div>
            </Link>
            {onClose && (
              <button
                onClick={onClose}
                className="lg:hidden text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
                aria-label="Close sidebar"
              >
                <span className="material-symbols-outlined text-[20px] w-5 h-5 flex items-center justify-center">
                  close
                </span>
              </button>
            )}
          </div>

          {/* Main Navigation Group */}
          <nav className="flex flex-col gap-1.5 px-space-md">
            {navItems.map((item) => {
              const isActive = item.href ? pathname === item.href : false;

              if (item.href) {
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={onClose}
                    className={`flex items-center gap-space-md px-space-md py-space-sm transition-all duration-200 rounded-xl ${
                      isActive
                        ? "bg-teal-600 text-white font-label-md text-label-md shadow-md shadow-teal-600/25 border border-teal-400/30 backdrop-blur-md"
                        : "text-slate-600 hover:text-slate-900 hover:bg-white/70 border border-transparent hover:border-white/80"
                    }`}
                  >
                    <span
                      className={`material-symbols-outlined text-[20px] ${
                        isActive ? "text-white" : "text-slate-500"
                      }`}
                    >
                      {item.icon}
                    </span>
                    <span className="font-label-md text-label-md">{item.label}</span>
                  </Link>
                );
              }

              return (
                <div
                  key={item.label}
                  className="flex items-center justify-between px-space-md py-space-sm rounded-xl text-slate-400 opacity-60 cursor-not-allowed select-none"
                  title={`${item.label} (Not available)`}
                >
                  <div className="flex items-center gap-space-md">
                    <span className="material-symbols-outlined text-[20px] text-slate-400">
                      {item.icon}
                    </span>
                    <span className="font-label-md text-label-md">{item.label}</span>
                  </div>
                </div>
              );
            })}
          </nav>
        </div>

        {/* Bottom Group: Logout */}
        <div className="flex flex-col gap-1 px-space-md pt-space-md border-t border-white/60">
          <nav className="flex flex-col gap-1.5">
            <div
              className="flex items-center gap-space-md px-space-md py-space-sm rounded-xl text-slate-500 hover:bg-slate-100/70 cursor-pointer transition-colors border border-transparent"
              onClick={async () => {
                if (typeof window !== "undefined") {
                  try {
                    await fetch("http://localhost:5001/api/auth/logout", {
                      method: "POST",
                      credentials: "include",
                    });
                  } catch {}
                  localStorage.removeItem("token");
                  localStorage.removeItem("mediflow_user");
                  window.location.href = "/login";
                }
              }}
            >
              <span className="material-symbols-outlined text-[20px] text-rose-500">
                logout
              </span>
              <span className="font-label-md text-label-md text-slate-700">Logout</span>
            </div>
          </nav>
        </div>
      </aside>
    </>
  );
}
