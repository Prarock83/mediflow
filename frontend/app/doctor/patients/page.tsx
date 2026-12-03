"use client";

import { scheduleEffect } from "@/lib/schedule-effect";

import { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import DoctorLayout from "@/components/doctor/DoctorLayout";
import {
  Appointment,
  DoctorProfile,
  NotificationItem,
  fetchDoctorMe,
  fetchDoctorAppointments,
  fetchPatientNotifications,
} from "@/lib/api";

interface DerivedPatient {
  patientId: string;
  name: string;
  email: string;
  phoneNumber?: string;
  totalAppointments: number;
  lastVisitDate: string;
  lastStatus: Appointment["status"];
}

export default function DoctorPatientsPage() {
  const [doctor, setDoctor] = useState<DoctorProfile | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [docProfile, appsData, notifsData] = await Promise.all([
        fetchDoctorMe(),
        fetchDoctorAppointments(),
        fetchPatientNotifications(),
      ]);
      setDoctor(docProfile);
      setAppointments(appsData || []);
      setNotifications(notifsData || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load patients.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => scheduleEffect(() => {
    loadData();
  }), [loadData]);

  const patients = useMemo<DerivedPatient[]>(() => {
    const map = new Map<string, DerivedPatient>();
    for (const app of appointments) {
      const u = app.patient?.user;
      const existing = map.get(app.patientId);
      const appTime = new Date(app.appointmentDate).getTime();
      const name = u ? `${u.firstName} ${u.lastName}`.trim() : "Patient";

      if (!existing) {
        map.set(app.patientId, {
          patientId: app.patientId,
          name,
          email: u?.email || "—",
          phoneNumber: u?.phoneNumber,
          totalAppointments: 1,
          lastVisitDate: app.appointmentDate,
          lastStatus: app.status,
        });
      } else {
        existing.totalAppointments += 1;
        if (appTime > new Date(existing.lastVisitDate).getTime()) {
          existing.lastVisitDate = app.appointmentDate;
          existing.lastStatus = app.status;
        }
      }
    }
    return Array.from(map.values());
  }, [appointments]);

  const filteredPatients = patients.filter((p) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return p.name.toLowerCase().includes(q) || p.email.toLowerCase().includes(q);
  });

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <DoctorLayout
      doctor={doctor}
      unreadNotificationsCount={unreadCount}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold font-headline-lg text-slate-900">
              My Patients
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Patients associated with your scheduled and completed appointments.
            </p>
          </div>
          <span className="text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 px-3 py-1.5 rounded-full w-fit">
            {patients.length} Authorized Patient{patients.length === 1 ? "" : "s"}
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-36 bg-white rounded-2xl border border-slate-200/80" />
            ))}
          </div>
        ) : error ? (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-8 text-center">
            <p className="text-rose-700 font-semibold mb-3">{error}</p>
            <button
              onClick={loadData}
              className="px-5 py-2 bg-teal-600 text-white rounded-xl text-sm font-semibold cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : filteredPatients.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center">
            <span className="material-symbols-outlined text-4xl text-slate-300 mb-2">
              groups
            </span>
            <h3 className="text-base font-bold text-slate-800">No patients found</h3>
            <p className="text-sm text-slate-500 mt-1">
              Patients appear here once they book an appointment with you.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredPatients.map((p) => {
              const initials = p.name
                .split(/\s+/)
                .map((s) => s[0])
                .join("")
                .slice(0, 2)
                .toUpperCase();
              const formattedDate = new Date(p.lastVisitDate).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              });

              return (
                <div
                  key={p.patientId}
                  className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-11 h-11 rounded-full bg-teal-50 border border-teal-200/70 text-teal-800 font-bold text-sm flex items-center justify-center shrink-0">
                      {initials || "PT"}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-900 text-sm truncate">{p.name}</h3>
                      <p className="text-xs text-slate-500 truncate">{p.email}</p>
                      {p.phoneNumber && (
                        <p className="text-xs text-slate-500 mt-0.5">{p.phoneNumber}</p>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                    <div>
                      <span className="font-semibold text-slate-900">
                        {p.totalAppointments}
                      </span>{" "}
                      visit{p.totalAppointments === 1 ? "" : "s"} • Last: {formattedDate}
                    </div>
                    <Link
                      href="/doctor/appointments"
                      className="text-teal-700 font-semibold hover:underline"
                    >
                      Visits →
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DoctorLayout>
  );
}
