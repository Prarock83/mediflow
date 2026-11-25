"use client";

import { useState } from "react";
import DoctorSidebar from "./DoctorSidebar";
import DoctorTopbar from "./DoctorTopbar";
import { DoctorProfile } from "@/lib/api";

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
