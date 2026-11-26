"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import AdminSidebar from "./AdminSidebar";
import AdminTopbar from "./AdminTopbar";
import { useAuth } from "@/lib/auth-context";

interface AdminLayoutProps {
  children: React.ReactNode;
  searchQuery?: string;
  onSearchChange?: (val: string) => void;
  searchPlaceholder?: string;
}

export default function AdminLayout({
  children,
  searchQuery = "",
  onSearchChange,
  searchPlaceholder,
}: AdminLayoutProps) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const { user, isLoading, isAuthenticated } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      router.replace(`/login?next=${encodeURIComponent(pathname || "/admin/dashboard")}`);
      return;
    }
    if (user && user.role !== "ADMIN") {
      router.replace(user.role === "DOCTOR" ? "/doctor/dashboard" : "/dashboard");
    }
  }, [isLoading, isAuthenticated, user, router, pathname]);

  if (isLoading || !isAuthenticated || (user && user.role !== "ADMIN")) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-slate-500 font-medium">Verifying admin session...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 font-body-md text-body-md text-slate-800 antialiased relative min-h-screen selection:bg-teal-100 selection:text-teal-900">
      <AdminSidebar
        isOpen={mobileSidebarOpen}
        onClose={() => setMobileSidebarOpen(false)}
      />

      <div className="lg:pl-64 flex flex-col min-h-screen relative z-10">
        <AdminTopbar
          onToggleMobileSidebar={() => setMobileSidebarOpen(!mobileSidebarOpen)}
          searchQuery={searchQuery}
          onSearchChange={onSearchChange}
          searchPlaceholder={searchPlaceholder}
        />

        <main className="w-full pt-16 flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1280px] mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
