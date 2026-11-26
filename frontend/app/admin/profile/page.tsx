"use client";

import AdminLayout from "@/components/admin/AdminLayout";
import { useAuth } from "@/lib/auth-context";

export default function AdminProfilePage() {
  const { user } = useAuth();
  const displayName = user?.name || "System Admin";
  const initials = displayName
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <AdminLayout>
      <div className="max-w-2xl flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-bold font-headline-lg text-slate-900">
            Admin Profile
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Authenticated administrator account details.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-5">
          <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
            <div className="w-14 h-14 rounded-full bg-teal-700 text-white font-bold text-lg flex items-center justify-center">
              {initials || "AD"}
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">{displayName}</h2>
              <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200 mt-1">
                {user?.role || "ADMIN"}
              </span>
            </div>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Account ID</span>
              <span className="font-mono text-xs text-slate-700">{user?.id || "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Email</span>
              <span className="text-slate-900 font-medium">{user?.email || "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Access Scope</span>
              <span className="text-slate-800">
                Users, Doctors, Patients, Appointments, Audit Logs
              </span>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
