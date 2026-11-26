"use client";

import { useState } from "react";
import Link from "next/link";
import AdminLayout from "@/components/admin/AdminLayout";
import { useAuth } from "@/lib/auth-context";

export default function AdminSettingsPage() {
  const { user, logout } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  const handleLogout = async () => {
    setSigningOut(true);
    await logout();
  };

  return (
    <AdminLayout>
      <div className="max-w-3xl flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-bold font-headline-lg text-slate-900">
            Admin Portal Settings
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Session security and administrative control shortcuts.
          </p>
        </div>

        <section className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-4">
          <h2 className="text-base font-bold text-slate-900 pb-3 border-b border-slate-100">
            Authenticated Session
          </h2>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Administrator</span>
              <span className="font-semibold text-slate-900">
                {user?.name || "System Admin"}
              </span>
            </div>
            {user?.email && (
              <div className="flex justify-between">
                <span className="text-slate-500">Email</span>
                <span className="text-slate-800">{user.email}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-500">Session Protection</span>
              <span className="text-xs font-medium text-emerald-700">
                httpOnly Cookie + RBAC Enforced
              </span>
            </div>
          </div>
          <div className="pt-3 border-t border-slate-100 flex justify-end">
            <button
              onClick={handleLogout}
              disabled={signingOut}
              className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-sm font-semibold disabled:opacity-50 cursor-pointer"
            >
              {signingOut ? "Signing Out..." : "Sign Out of Session"}
            </button>
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-3">
          <h2 className="text-base font-bold text-slate-900 pb-3 border-b border-slate-100">
            Governance &amp; Oversight Modules
          </h2>
          <Link
            href="/admin/doctors"
            className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200/70 hover:border-teal-400 hover:bg-slate-50/70 transition-all"
          >
            <div>
              <p className="text-sm font-bold text-slate-900">
                Doctor Account Activation
              </p>
              <p className="text-xs text-slate-500">
                Activate or deactivate clinician portal access.
              </p>
            </div>
            <span className="material-symbols-outlined text-slate-400">chevron_right</span>
          </Link>

          <Link
            href="/admin/patients"
            className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200/70 hover:border-teal-400 hover:bg-slate-50/70 transition-all"
          >
            <div>
              <p className="text-sm font-bold text-slate-900">
                Patient Account Activation
              </p>
              <p className="text-xs text-slate-500">
                Activate or deactivate patient portal access.
              </p>
            </div>
            <span className="material-symbols-outlined text-slate-400">chevron_right</span>
          </Link>

          <Link
            href="/admin/audit-logs"
            className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200/70 hover:border-teal-400 hover:bg-slate-50/70 transition-all"
          >
            <div>
              <p className="text-sm font-bold text-slate-900">System Audit Trail</p>
              <p className="text-xs text-slate-500">
                Inspect all audited clinical and administrative events.
              </p>
            </div>
            <span className="material-symbols-outlined text-slate-400">chevron_right</span>
          </Link>
        </section>
      </div>
    </AdminLayout>
  );
}
