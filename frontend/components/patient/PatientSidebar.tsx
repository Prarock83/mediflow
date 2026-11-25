"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

interface PatientSidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export default function PatientSidebar({ isOpen = false, onClose }: PatientSidebarProps) {
  const pathname = usePathname();
  const { logout } = useAuth();

  const handleLogout = async () => {
    if (onClose) onClose();
    await logout();
  };

  const mainNavItems = [
    { href: "/dashboard", label: "Dashboard", icon: "grid_view" },
    { href: "/doctors", label: "Find Doctors", icon: "person_search" },
    { href: "/appointments", label: "Appointments", icon: "calendar_today" },
    { href: "/medical-records", label: "Medical Records", icon: "folder_shared" },
    { href: "/prescriptions", label: "Prescriptions", icon: "prescriptions" },
    { href: "/notifications", label: "Notifications", icon: "notifications" },
  ];

  const bottomNavItems = [
    { href: "/profile", label: "Profile", icon: "account_circle" },
    { href: "/settings", label: "Settings", icon: "settings" },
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
        className={`fixed left-0 top-0 h-full w-64 bg-white/75 backdrop-blur-xl border-r border-slate-200/70 shadow-[4px_0_24px_rgba(15,23,42,0.03)] z-50 flex flex-col justify-between pt-5 pb-5 transition-transform duration-300 ${
          isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="flex flex-col">
          {/* Logo & Brand Header */}
          <div className="px-5 mb-7 flex items-center justify-between">
            <Link href="/dashboard" className="flex items-center gap-3 group">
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
                  Healthcare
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
          <nav className="flex flex-col gap-1.5 px-3">
            {mainNavItems.map((item) => {
              const isActive =
                pathname === item.href ||
                (item.href !== "/dashboard" && pathname.startsWith(item.href));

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
                  <span className="font-label-md text-label-md whitespace-nowrap">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Navigation Group */}
        <div className="flex flex-col gap-1 px-3 pt-3 border-t border-slate-200/60 mt-auto">
          <nav className="flex flex-col gap-1.5">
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
                  <span className="font-label-md text-label-md whitespace-nowrap">{item.label}</span>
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
