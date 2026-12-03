"use client";

import { scheduleEffect } from "@/lib/schedule-effect";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import AdminLayout from "@/components/admin/AdminLayout";
import {
  Appointment,
  AuditLogItem,
  fetchAdminUsers,
  fetchAdminDoctors,
  fetchAdminPatients,
  fetchAdminAppointments,
  fetchAdminAuditLogs,
} from "@/lib/api";
import { formatActivityTimestamp, formatDoctorName, formatTimeRange } from "@/lib/format";

export default function AdminDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [counts, setCounts] = useState({
    users: 0,
    doctors: 0,
    patients: 0,
    appointments: 0,
    auditLogs: 0,
  });
  const [recentAppointments, setRecentAppointments] = useState<Appointment[]>([]);
  const [recentLogs, setRecentLogs] = useState<AuditLogItem[]>([]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [usersRes, doctorsRes, patientsRes, appsRes, logsRes] = await Promise.all([
        fetchAdminUsers({ page: 1, limit: 1 }),
        fetchAdminDoctors({ page: 1, limit: 1 }),
        fetchAdminPatients({ page: 1, limit: 1 }),
        fetchAdminAppointments({ page: 1, limit: 5 }),
        fetchAdminAuditLogs({ page: 1, limit: 6 }),
      ]);

      setCounts({
        users: usersRes.pagination?.total ?? usersRes.data.length,
        doctors: doctorsRes.pagination?.total ?? doctorsRes.data.length,
        patients: patientsRes.pagination?.total ?? patientsRes.data.length,
        appointments: appsRes.pagination?.total ?? appsRes.data.length,
        auditLogs: logsRes.pagination?.total ?? logsRes.data.length,
      });
      setRecentAppointments(appsRes.data || []);
      setRecentLogs(logsRes.data || []);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to load admin dashboard metrics."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => scheduleEffect(() => {
    loadDashboard();
  }), [loadDashboard]);

  return (
    <AdminLayout>
      {error && !loading ? (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-8 text-center my-8 max-w-2xl mx-auto">
          <h3 className="text-lg font-bold text-slate-900 mb-2">
            Unable to load Admin Dashboard
          </h3>
          <p className="text-sm text-rose-700 mb-5">{error}</p>
          <button
            onClick={loadDashboard}
            className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-sm font-semibold cursor-pointer"
          >
            Try Again
          </button>
        </div>
      ) : loading ? (
        <div className="space-y-6 animate-pulse">
          <div className="h-9 w-72 bg-slate-200 rounded-lg" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-28 bg-white rounded-xl border border-slate-200/70" />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-72 bg-white rounded-2xl border border-slate-200/70" />
            <div className="h-72 bg-white rounded-2xl border border-slate-200/70" />
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold font-headline-lg text-slate-900">
                Admin Dashboard
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                Live platform overview across users, clinicians, patients, and audit trails.
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <Link
                href="/admin/audit-logs"
                className="px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200/80 text-slate-700 rounded-xl text-sm font-semibold shadow-2xs"
              >
                Audit Logs ({counts.auditLogs})
              </Link>
              <Link
                href="/admin/users"
                className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-sm font-semibold shadow-sm"
              >
                Manage Users
              </Link>
            </div>
          </div>

          {/* 4 Live Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Link
              href="/admin/users"
              className="bg-white border border-slate-200/70 rounded-xl p-5 shadow-2xs hover:border-teal-300 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-slate-600 text-sm font-semibold">Total Users</span>
                <span className="material-symbols-outlined text-teal-600 text-xl">
                  manage_accounts
                </span>
              </div>
              <p className="text-3xl font-bold text-slate-900 mt-3">{counts.users}</p>
              <p className="text-xs text-slate-500 mt-1">All registered accounts</p>
            </Link>

            <Link
              href="/admin/doctors"
              className="bg-white border border-slate-200/70 rounded-xl p-5 shadow-2xs hover:border-teal-300 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-slate-600 text-sm font-semibold">Doctors</span>
                <span className="material-symbols-outlined text-indigo-600 text-xl">
                  stethoscope
                </span>
              </div>
              <p className="text-3xl font-bold text-slate-900 mt-3">{counts.doctors}</p>
              <p className="text-xs text-slate-500 mt-1">Registered clinicians</p>
            </Link>

            <Link
              href="/admin/patients"
              className="bg-white border border-slate-200/70 rounded-xl p-5 shadow-2xs hover:border-teal-300 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-slate-600 text-sm font-semibold">Patients</span>
                <span className="material-symbols-outlined text-emerald-600 text-xl">
                  groups
                </span>
              </div>
              <p className="text-3xl font-bold text-slate-900 mt-3">{counts.patients}</p>
              <p className="text-xs text-slate-500 mt-1">Registered patient profiles</p>
            </Link>

            <Link
              href="/admin/appointments"
              className="bg-white border border-slate-200/70 rounded-xl p-5 shadow-2xs hover:border-teal-300 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-slate-600 text-sm font-semibold">Appointments</span>
                <span className="material-symbols-outlined text-amber-600 text-xl">
                  calendar_today
                </span>
              </div>
              <p className="text-3xl font-bold text-slate-900 mt-3">
                {counts.appointments}
              </p>
              <p className="text-xs text-slate-500 mt-1">Total platform bookings</p>
            </Link>
          </div>

          {/* Two-Column Recent Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <section className="bg-white border border-slate-200/70 rounded-2xl p-6 shadow-2xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h2 className="text-base font-bold text-slate-900">
                  Recent Appointments
                </h2>
                <Link
                  href="/admin/appointments"
                  className="text-xs font-semibold text-teal-700 hover:underline"
                >
                  View all →
                </Link>
              </div>
              {recentAppointments.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  No appointments recorded yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 mt-2">
                  {recentAppointments.map((app) => {
                    const pName = app.patient?.user
                      ? `${app.patient.user.firstName} ${app.patient.user.lastName}`
                      : "Patient";
                    const dName = formatDoctorName(
                      app.doctor?.user?.firstName,
                      app.doctor?.user?.lastName,
                      false
                    );
                    return (
                      <div key={app.id} className="py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {pName} → {dName}
                          </p>
                          <p className="text-xs text-slate-500">
                            {new Date(app.appointmentDate).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}{" "}
                            • {formatTimeRange(app.startTime, app.endTime)}
                          </p>
                        </div>
                        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 shrink-0">
                          {app.status}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="bg-white border border-slate-200/70 rounded-2xl p-6 shadow-2xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h2 className="text-base font-bold text-slate-900">
                  Recent Audit Logs
                </h2>
                <Link
                  href="/admin/audit-logs"
                  className="text-xs font-semibold text-teal-700 hover:underline"
                >
                  View all →
                </Link>
              </div>
              {recentLogs.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  No audit events recorded yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 mt-2">
                  {recentLogs.map((log) => (
                    <div key={log.id} className="py-3 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900">
                          {log.action}{" "}
                          <span className="font-normal text-slate-500">
                            ({log.entity})
                          </span>
                        </p>
                        {log.details && (
                          <p className="text-xs text-slate-600 mt-0.5 truncate">
                            {log.details}
                          </p>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-400 shrink-0">
                        {formatActivityTimestamp(log.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
