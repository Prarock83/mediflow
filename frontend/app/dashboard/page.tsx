"use client";

import { scheduleEffect } from "@/lib/schedule-effect";

import { useEffect, useState, useCallback } from "react";
import PatientLayout from "@/components/patient/PatientLayout";
import DashboardHeader from "@/components/patient/DashboardHeader";
import DashboardStats from "@/components/patient/DashboardStats";
import UpcomingAppointmentCard from "@/components/patient/UpcomingAppointmentCard";
import QuickActions from "@/components/patient/QuickActions";
import RecentActivity, { ActivityItem } from "@/components/patient/RecentActivity";
import RecommendedDoctors from "@/components/patient/RecommendedDoctors";
import {
  fetchPatientAppointments,
  fetchPatientMedicalRecords,
  fetchPatientPrescriptions,
  fetchPatientNotifications,
  Appointment,
} from "@/lib/api";
import { formatActivityTimestamp, formatDoctorName } from "@/lib/format";

export default function PatientDashboardPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [upcomingAppointment, setUpcomingAppointment] = useState<Appointment | null>(null);
  const [recentActivities, setRecentActivities] = useState<ActivityItem[]>([]);
  const [stats, setStats] = useState({
    upcomingAppointmentsCount: 0,
    nextAppointmentText: "No upcoming appointment",
    medicalRecordsCount: 0,
    recordsUpdatedText: "No records yet",
    activePrescriptionsCount: 0,
    unreadNotificationsCount: 0,
  });

  const loadDashboardData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [appointmentsRes, recordsRes, prescriptionsRes, notificationsRes] =
        await Promise.allSettled([
          fetchPatientAppointments(),
          fetchPatientMedicalRecords(),
          fetchPatientPrescriptions(),
          fetchPatientNotifications(),
        ]);

      const appointments =
        appointmentsRes.status === "fulfilled" ? appointmentsRes.value : [];
      const records = recordsRes.status === "fulfilled" ? recordsRes.value : [];
      const prescriptions =
        prescriptionsRes.status === "fulfilled" ? prescriptionsRes.value : [];
      const notifications =
        notificationsRes.status === "fulfilled" ? notificationsRes.value : [];

      // Filter upcoming appointments (PENDING or CONFIRMED)
      const upcoming = appointments.filter(
        (app) => app.status === "PENDING" || app.status === "CONFIRMED"
      );

      // Sort by appointmentDate ascending
      upcoming.sort(
        (a, b) =>
          new Date(a.appointmentDate).getTime() -
          new Date(b.appointmentDate).getTime()
      );

      const nextApp = upcoming[0] || null;
      setUpcomingAppointment(nextApp);

      const nextAppointmentText = nextApp
        ? `Next on ${new Date(nextApp.appointmentDate).toLocaleDateString("en-US", {
            weekday: "short",
            month: "short",
            day: "numeric",
          })}`
        : "No upcoming appointment";

      const recordsUpdatedText =
        records.length > 0
          ? `${records.length} record${records.length > 1 ? "s" : ""} on file`
          : "No records yet";

      const unreadCount = notifications.filter((n) => !n.isRead).length;

      // Build real recent activity items from existing API responses
      const combinedActivities: Array<ActivityItem & { sortTime: number }> = [];

      for (const app of appointments) {
        const docName = formatDoctorName(
          app.doctor?.user?.firstName,
          app.doctor?.user?.lastName,
          false
        );
        const statusLabel = app.status.charAt(0) + app.status.slice(1).toLowerCase().replace("_", " ");
        combinedActivities.push({
          id: `app-${app.id}`,
          title: `Appointment ${statusLabel}`,
          timestamp: formatActivityTimestamp(app.appointmentDate),
          description: app.reason
            ? `${docName} — ${app.reason}`
            : `Visit with ${docName}`,
          icon: "event_available",
          bgColor: "bg-teal-50",
          borderColor: "border-teal-200/70",
          textColor: "text-teal-800",
          sortTime: new Date(app.appointmentDate).getTime() || 0,
        });
      }

      for (const rx of prescriptions) {
        const docName = formatDoctorName(
          rx.doctor?.user?.firstName,
          rx.doctor?.user?.lastName,
          false
        );
        const meds = rx.items?.map((i) => i.medicationName).filter(Boolean).join(", ");
        combinedActivities.push({
          id: `rx-${rx.id}`,
          title: "Prescription Created",
          timestamp: formatActivityTimestamp(rx.createdAt),
          description: meds
            ? `${docName} prescribed ${meds}.`
            : `Prescription issued by ${docName}.`,
          icon: "prescriptions",
          bgColor: "bg-emerald-50",
          borderColor: "border-emerald-200/70",
          textColor: "text-emerald-800",
          sortTime: new Date(rx.createdAt).getTime() || 0,
        });
      }

      for (const rec of records) {
        const rawDate = rec.createdAt || rec.recordDate;
        combinedActivities.push({
          id: `rec-${rec.id}`,
          title: rec.title || "Medical Record Updated",
          timestamp: formatActivityTimestamp(rawDate),
          description: rec.description || "Medical record added to your portal.",
          icon: "biotech",
          bgColor: "bg-indigo-50",
          borderColor: "border-indigo-200/70",
          textColor: "text-indigo-800",
          sortTime: new Date(rawDate).getTime() || 0,
        });
      }

      for (const notif of notifications) {
        combinedActivities.push({
          id: `notif-${notif.id}`,
          title: notif.title,
          timestamp: formatActivityTimestamp(notif.createdAt),
          description: notif.message,
          icon: "notifications",
          bgColor: "bg-sky-50",
          borderColor: "border-sky-200/70",
          textColor: "text-sky-800",
          sortTime: new Date(notif.createdAt).getTime() || 0,
        });
      }

      combinedActivities.sort((a, b) => b.sortTime - a.sortTime);
      setRecentActivities(
        combinedActivities.slice(0, 5).map(({ sortTime: _sortTime, ...item }) => item)
      );

      setStats({
        upcomingAppointmentsCount: upcoming.length,
        nextAppointmentText,
        medicalRecordsCount: records.length,
        recordsUpdatedText,
        activePrescriptionsCount: prescriptions.length,
        unreadNotificationsCount: unreadCount,
      });
    } catch (err) {
      console.error("Failed to load dashboard data:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => scheduleEffect(() => {
    loadDashboardData();
  }), [loadDashboardData]);

  return (
    <PatientLayout unreadNotificationsCount={stats.unreadNotificationsCount}>
      <div className="flex flex-col w-full gap-space-lg max-w-7xl mx-auto">
        {/* Top Welcome Banner */}
        <DashboardHeader />

        {/* Key Metric Overview Row */}
        <DashboardStats stats={stats} isLoading={isLoading} />

        {/* Main Two-Column Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-start">
          {/* Left Column: ~65% (8 of 12 cols) */}
          <div className="lg:col-span-8 flex flex-col gap-space-lg">
            {/* 1. Next Scheduled Appointment */}
            <UpcomingAppointmentCard
              appointment={upcomingAppointment}
              isLoading={isLoading}
            />

            {/* 2. Quick Clinical Actions */}
            <QuickActions />

            {/* 3. Recent Medical Activity */}
            <RecentActivity activities={recentActivities} isLoading={isLoading} />
          </div>

          {/* Right Column: ~35% (4 of 12 cols) */}
          <div className="lg:col-span-4 flex flex-col gap-space-lg">
            {/* Recommended Doctors */}
            <RecommendedDoctors />
          </div>
        </div>
      </div>
    </PatientLayout>
  );
}
