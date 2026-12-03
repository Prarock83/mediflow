"use client";

import { scheduleEffect } from "@/lib/schedule-effect";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import DoctorLayout from "@/components/doctor/DoctorLayout";
import {
  DoctorProfile,
  NotificationItem,
  fetchDoctorMe,
  fetchPatientNotifications,
} from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { formatDoctorName } from "@/lib/format";

export default function DoctorSettingsPage() {
  const { user, logout } = useAuth();
  const [doctor, setDoctor] = useState<DoctorProfile | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [signingOut, setSigningOut] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [docProfile, notifsData] = await Promise.all([
        fetchDoctorMe(),
        fetchPatientNotifications(),
      ]);
      setDoctor(docProfile);
      setNotifications(notifsData || []);
    } catch (err) {
      console.error("Failed to load doctor settings:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => scheduleEffect(() => {
    loadData();
  }), [loadData]);

  const handleLogout = async () => {
    setSigningOut(true);
    await logout();
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const displayName = user?.name
    ? formatDoctorName(user.name, undefined, false)
    : "Doctor Account";

  return (
    <DoctorLayout doctor={doctor} unreadNotificationsCount={unreadCount}>
      <div className="max-w-3xl flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-bold font-headline-lg text-slate-900">
            Account &amp; Portal Settings
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Review your active clinical session and jump to supported profile or schedule controls.
          </p>
        </div>

        {/* Account & Session Card */}
        <section className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-4">
          <h2 className="text-base font-bold text-slate-900 pb-3 border-b border-slate-100">
            Authenticated Session
          </h2>
          {loading ? (
            <div className="h-20 bg-slate-100 rounded-xl animate-pulse" />
          ) : (
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Account Name</span>
                <span className="font-semibold text-slate-900">{displayName}</span>
              </div>
              {user?.email && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Email</span>
                  <span className="text-slate-800">{user.email}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">Role</span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200">
                  {user?.role || "DOCTOR"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Session Security</span>
                <span className="text-xs font-medium text-emerald-700">
                  httpOnly Cookie Authenticated
                </span>
              </div>
            </div>
          )}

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

        {/* Supported Configuration Links */}
        <section className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-3">
          <h2 className="text-base font-bold text-slate-900 pb-3 border-b border-slate-100">
            Clinical Configuration
          </h2>
          <Link
            href="/doctor/profile"
            className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200/70 hover:border-teal-400 hover:bg-slate-50/70 transition-all"
          >
            <div>
              <p className="text-sm font-bold text-slate-900">
                Credentials, Fee &amp; Biography
              </p>
              <p className="text-xs text-slate-500">
                Update license number, years of experience, consultation fee, and bio.
              </p>
            </div>
            <span className="material-symbols-outlined text-slate-400">chevron_right</span>
          </Link>

          <Link
            href="/doctor/availability"
            className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200/70 hover:border-teal-400 hover:bg-slate-50/70 transition-all"
          >
            <div>
              <p className="text-sm font-bold text-slate-900">
                Weekly Availability Windows
              </p>
              <p className="text-xs text-slate-500">
                Configure active consultation days, hours, and appointment slot durations.
              </p>
            </div>
            <span className="material-symbols-outlined text-slate-400">chevron_right</span>
          </Link>
        </section>
      </div>
    </DoctorLayout>
  );
}
