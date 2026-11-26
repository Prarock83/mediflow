"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import DoctorSidebar from "./DoctorSidebar";
import DoctorTopbar from "./DoctorTopbar";
import { DoctorProfile } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

interface DoctorLayoutProps {
  children: React.ReactNode;
  doctor: DoctorProfile | null;
  unreadNotificationsCount?: number;
  searchQuery?: string;
  onSearchChange?: (val: string) => void;
}

export default function DoctorLayout({
  children,
  doctor,
  unreadNotificationsCount = 0,
  searchQuery = "",
  onSearchChange,
}: DoctorLayoutProps) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const { user, isLoading, isAuthenticated } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      router.replace(`/login?next=${encodeURIComponent(pathname || "/doctor/dashboard")}`);
      return;
    }
    if (user && user.role !== "DOCTOR") {
      router.replace(user.role === "ADMIN" ? "/admin/dashboard" : "/dashboard");
    }
  }, [isLoading, isAuthenticated, user, router, pathname]);

  if (isLoading || !isAuthenticated || (user && user.role !== "DOCTOR")) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-slate-500 font-medium">Verifying doctor session...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 font-body-md text-body-md text-slate-800 antialiased relative min-h-screen selection:bg-teal-100 selection:text-teal-900">
      {/* Sidebar */}
      <DoctorSidebar
        isOpen={mobileSidebarOpen}
        onClose={() => setMobileSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <div className="lg:pl-64 flex flex-col min-h-screen relative z-10">
        {/* Topbar */}
        <DoctorTopbar
          doctor={doctor}
          unreadNotificationsCount={unreadNotificationsCount}
          onToggleMobileSidebar={() => setMobileSidebarOpen(!mobileSidebarOpen)}
          searchQuery={searchQuery}
          onSearchChange={onSearchChange}
        />

        {/* Page Content Container */}
        <main className="w-full pt-16 flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1280px] mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
