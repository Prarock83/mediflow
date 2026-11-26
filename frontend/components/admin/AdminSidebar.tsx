"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

interface AdminSidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export default function AdminSidebar({ isOpen = false, onClose }: AdminSidebarProps) {
  const pathname = usePathname();
  const { logout } = useAuth();

  const mainNavItems = [
    { label: "Dashboard", href: "/admin/dashboard", icon: "grid_view" },
    { label: "Users", href: "/admin/users", icon: "manage_accounts" },
    { label: "Doctors", href: "/admin/doctors", icon: "stethoscope" },
    { label: "Patients", href: "/admin/patients", icon: "groups" },
    { label: "Appointments", href: "/admin/appointments", icon: "calendar_today" },
    { label: "Audit Logs", href: "/admin/audit-logs", icon: "receipt_long" },
  ];

  const bottomNavItems = [
    { label: "Profile", href: "/admin/profile", icon: "account_circle" },
    { label: "Settings", href: "/admin/settings", icon: "settings" },
  ];

  const handleLogout = async () => {
    if (onClose) onClose();
    await logout();
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed left-0 top-0 h-full w-64 bg-white/75 backdrop-blur-xl border-r border-slate-200/70 shadow-[4px_0_24px_rgba(15,23,42,0.03)] z-50 flex flex-col justify-between pt-5 pb-5 transition-transform duration-300 ${
          isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="flex flex-col overflow-y-auto">
          <div className="px-5 mb-6 flex items-center justify-between">
            <Link href="/admin/dashboard" className="flex items-center gap-3 group">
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
                  Admin Portal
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

          <nav className="flex flex-col gap-1 px-3">
            {mainNavItems.map((item) => {
              const isActive =
                pathname === item.href ||
                (item.href !== "/admin/dashboard" && pathname.startsWith(item.href));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  className={`flex items-center gap-3 px-3.5 py-2.5 transition-all duration-200 rounded-xl ${
                    isActive
                      ? "bg-teal-600 text-white font-label-md text-label-md shadow-md shadow-teal-600/25 border border-teal-400/30 backdrop-blur-md"
                      : "text-slate-600 hover:text-slate-900 hover:bg-white/80 border border-transparent hover:border-slate-200/60"
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[20px] w-6 h-6 shrink-0 flex items-center justify-center ${
                      isActive ? "text-white" : "text-slate-500"
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span className="font-label-md text-label-md whitespace-nowrap">
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col gap-1 px-3 pt-3 border-t border-slate-200/60 mt-auto">
          <nav className="flex flex-col gap-1">
            {bottomNavItems.map((item) => {
              const isActive = pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  className={`flex items-center gap-3 px-3.5 py-2.5 transition-all duration-150 rounded-xl ${
                    isActive
                      ? "bg-teal-600 text-white font-label-md text-label-md shadow-md shadow-teal-600/25 border border-teal-400/30"
                      : "text-slate-600 hover:text-slate-900 hover:bg-white/80 border border-transparent hover:border-slate-200/60"
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[20px] w-6 h-6 shrink-0 flex items-center justify-center ${
                      isActive ? "text-white" : "text-slate-500"
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span className="font-label-md text-label-md whitespace-nowrap">
                    {item.label}
                  </span>
                </Link>
              );
            })}

            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-rose-600 hover:bg-rose-50/80 transition-colors border border-transparent hover:border-rose-100 text-left w-full cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px] w-6 h-6 shrink-0 flex items-center justify-center">
                logout
              </span>
              <span className="font-label-md text-label-md whitespace-nowrap">Logout</span>
            </button>
          </nav>
        </div>
      </aside>
    </>
  );
}
