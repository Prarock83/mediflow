"use client";

import { scheduleEffect } from "@/lib/schedule-effect";

import { useEffect, useState, useCallback } from "react";
import DoctorLayout from "@/components/doctor/DoctorLayout";
import {
  DoctorProfile,
  NotificationItem,
  fetchDoctorMe,
  fetchPatientNotifications,
  markNotificationAsRead,
  deleteNotification,
} from "@/lib/api";
import { formatActivityTimestamp } from "@/lib/format";

export default function DoctorNotificationsPage() {
  const [doctor, setDoctor] = useState<DoctorProfile | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"ALL" | "UNREAD">("ALL");
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [docProfile, notifsData] = await Promise.all([
        fetchDoctorMe(),
        fetchPatientNotifications(),
      ]);
      setDoctor(docProfile);
      setNotifications(notifsData || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load notifications.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => scheduleEffect(() => {
    loadData();
  }), [loadData]);

  const handleMarkRead = async (id: string) => {
    setBusyId(id);
    try {
      const updated = await markNotificationAsRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? updated : n)));
    } catch (err) {
      console.error("Failed to mark notification as read:", err);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    try {
      await deleteNotification(id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    } catch (err) {
      console.error("Failed to delete notification:", err);
    } finally {
      setBusyId(null);
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const visible =
    filter === "UNREAD" ? notifications.filter((n) => !n.isRead) : notifications;

  return (
    <DoctorLayout doctor={doctor} unreadNotificationsCount={unreadCount}>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold font-headline-lg text-slate-900">
              Notifications
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Appointment alerts and clinical portal updates.
            </p>
          </div>
          <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-slate-200/80 w-fit">
            {(["ALL", "UNREAD"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  filter === tab
                    ? "bg-teal-600 text-white shadow-2xs"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {tab === "ALL"
                  ? `All (${notifications.length})`
                  : `Unread (${unreadCount})`}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="space-y-3 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-20 bg-white rounded-2xl border border-slate-200/80" />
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
        ) : visible.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center">
            <span className="material-symbols-outlined text-4xl text-slate-300 mb-2">
              notifications
            </span>
            <h3 className="text-base font-bold text-slate-800">No notifications</h3>
            <p className="text-sm text-slate-500 mt-1">
              {filter === "UNREAD"
                ? "You have no unread notifications."
                : "You're all caught up."}
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 shadow-2xs">
            {visible.map((n) => (
              <div
                key={n.id}
                className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  !n.isRead ? "bg-teal-50/30" : ""
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    {!n.isRead && (
                      <span className="w-2 h-2 rounded-full bg-teal-600 shrink-0" />
                    )}
                    <span className="font-bold text-slate-900 text-sm">{n.title}</span>
                    <span className="text-xs text-slate-400">
                      {formatActivityTimestamp(n.createdAt)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{n.message}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!n.isRead && (
                    <button
                      disabled={busyId === n.id}
                      onClick={() => handleMarkRead(n.id)}
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-teal-50 text-teal-800 border border-teal-200 hover:bg-teal-100 disabled:opacity-50 cursor-pointer"
                    >
                      Mark Read
                    </button>
                  )}
                  <button
                    disabled={busyId === n.id}
                    onClick={() => handleDelete(n.id)}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DoctorLayout>
  );
}
