"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import PatientSidebar from "./PatientSidebar";
import PatientTopbar from "./PatientTopbar";
import { useAuth } from "@/lib/auth-context";

interface PatientLayoutProps {
  children: React.ReactNode;
  unreadNotificationsCount?: number;
}

export default function PatientLayout({
  children,
  unreadNotificationsCount = 0,
}: PatientLayoutProps) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const { user, isLoading, isAuthenticated } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      router.replace(`/login?next=${encodeURIComponent(pathname || "/dashboard")}`);
      return;
    }
    if (user && user.role === "DOCTOR") {
      router.replace("/doctor/dashboard");
    } else if (user && user.role === "ADMIN") {
      router.replace("/admin/dashboard");
    }
  }, [isLoading, isAuthenticated, user, router, pathname]);

  if (isLoading || !isAuthenticated || (user && user.role !== "PATIENT")) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-slate-500 font-medium">Verifying session...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 font-body-md text-body-md text-on-surface antialiased relative min-h-screen selection:bg-teal-100 selection:text-teal-900">
      {/* Sidebar */}
      <PatientSidebar
        isOpen={mobileSidebarOpen}
        onClose={() => setMobileSidebarOpen(false)}
      />

      {/* Main Wrapper */}
      <div className="lg:pl-64 flex flex-col min-h-screen relative z-10">
        {/* Topbar */}
        <PatientTopbar
          onToggleMobileSidebar={() => setMobileSidebarOpen(!mobileSidebarOpen)}
          unreadNotificationsCount={unreadNotificationsCount}
        />

        {/* Page Content Container */}
        <main className="w-full pt-16 flex-1 px-4 sm:px-6 lg:px-8 py-5 sm:py-6 max-w-full overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}
