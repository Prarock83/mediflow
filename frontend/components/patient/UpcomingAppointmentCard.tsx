"use client";

import { useState } from "react";
import Link from "next/link";
import { Appointment } from "@/lib/api";
import { formatDoctorName, formatTimeRange } from "@/lib/format";

interface UpcomingAppointmentCardProps {
  appointment?: Appointment | null;
  isLoading?: boolean;
  error?: string | null;
}

export default function UpcomingAppointmentCard({
  appointment = null,
  isLoading = false,
  error = null,
}: UpcomingAppointmentCardProps) {
  const [imageError, setImageError] = useState(false);

  // Status mapping helper
  const getStatusBadge = (status?: string) => {
    switch (status) {
      case "PENDING":
        return {
          label: "Pending",
          className: "bg-amber-50 border-amber-200/70 text-amber-800",
          dotClassName: "bg-amber-600",
        };
      case "CONFIRMED":
        return {
          label: "Confirmed Visit",
          className: "bg-teal-50 border-teal-200/70 text-teal-800",
          dotClassName: "bg-teal-600",
        };
      case "COMPLETED":
        return {
          label: "Completed",
          className: "bg-blue-50 border-blue-200/70 text-blue-800",
          dotClassName: "bg-blue-600",
        };
      case "CANCELLED":
        return {
          label: "Cancelled",
          className: "bg-rose-50 border-rose-200/70 text-rose-800",
          dotClassName: "bg-rose-600",
        };
      case "NO_SHOW":
        return {
          label: "No Show",
          className: "bg-slate-100 border-slate-200/70 text-slate-700",
          dotClassName: "bg-slate-500",
        };
      default:
        return {
          label: "Confirmed Visit",
          className: "bg-teal-50 border-teal-200/70 text-teal-800",
          dotClassName: "bg-teal-600",
        };
    }
  };

  if (isLoading) {
    return (
      <section className="bg-white rounded-2xl p-space-lg border border-slate-200/80 shadow-sm animate-pulse">
        <div className="h-6 bg-slate-200 rounded w-48 mb-4" />
        <div className="flex gap-4 items-center mb-4">
          <div className="w-16 h-16 rounded-2xl bg-slate-200" />
          <div className="flex flex-col gap-2 flex-1">
            <div className="h-5 bg-slate-200 rounded w-40" />
            <div className="h-4 bg-slate-200 rounded w-32" />
          </div>
        </div>
        <div className="h-16 bg-slate-100 rounded-xl mb-4" />
      </section>
    );
  }

  if (error) {
    return (
      <section className="bg-white rounded-2xl p-space-lg border border-slate-200/80 shadow-sm text-center py-8">
        <span className="material-symbols-outlined text-rose-500 text-[32px] mb-2">
          error
        </span>
        <p className="font-headline-sm text-slate-800 font-semibold mb-1">
          Unable to load appointment
        </p>
        <p className="font-body-sm text-slate-500 mb-4">{error}</p>
        <Link
          href="/appointments"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-600 text-white rounded-xl font-label-md text-label-md hover:bg-teal-700 transition-all"
        >
          View Appointments List
        </Link>
      </section>
    );
  }

  // Meaningful empty state when no upcoming appointment is scheduled
  if (!appointment) {
    return (
      <section className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-sm text-center flex flex-col items-center justify-center">
        <div className="w-14 h-14 rounded-2xl bg-teal-50 border border-teal-200/60 text-teal-700 flex items-center justify-center mb-3 shadow-sm">
          <span className="material-symbols-outlined text-[28px]">calendar_today</span>
        </div>
        <h3 className="text-lg font-bold text-slate-900 font-headline-sm">
          No Upcoming Appointments
        </h3>
        <p className="text-sm text-slate-500 max-w-sm mt-1 mb-5">
          You don&apos;t have any scheduled appointments at this time. Book a visit with one of our certified specialists today.
        </p>
        <Link
          href="/doctors"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-label-md text-label-md rounded-xl shadow-sm transition-all"
        >
          <span className="material-symbols-outlined text-[18px]">person_search</span>
          <span>Book an Appointment</span>
        </Link>
      </section>
    );
  }

  const doctorUser = appointment.doctor?.user;
  const doctorName = formatDoctorName(
    doctorUser?.firstName,
    doctorUser?.lastName,
    true
  );

  const doctorSpecialization =
    appointment.doctor?.specialization?.name || "General Medicine & Healthcare";

  const statusBadge = getStatusBadge(appointment.status);
  const appointmentReason =
    appointment.reason || "Scheduled consultation & medical evaluation.";

  const formattedDate = (() => {
    try {
      const d = new Date(appointment.appointmentDate);
      return d.toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return appointment.appointmentDate;
    }
  })();

  const timeRange = formatTimeRange(appointment.startTime, appointment.endTime);

  return (
    <section className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-sm relative overflow-hidden">
      {/* Card Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-space-md gap-space-xs border-b border-slate-100">
        <div className="flex items-center gap-space-sm">
          <span className="font-headline-sm text-headline-sm text-slate-900 font-bold">
            Next Scheduled Appointment
          </span>
        </div>
        <div
          className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border font-label-sm text-label-sm font-semibold ${statusBadge.className}`}
        >
          <span className={`w-2 h-2 rounded-full ${statusBadge.dotClassName}`} />
          <span>{statusBadge.label}</span>
        </div>
      </div>

      {/* Doctor Info */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-space-md pt-space-md pb-space-md">
        {imageError ? (
          <div className="w-16 h-16 rounded-2xl bg-teal-50 border border-teal-200/80 text-teal-700 flex items-center justify-center font-bold text-lg shadow-sm shrink-0">
            <span className="material-symbols-outlined text-[32px]">person</span>
          </div>
        ) : (
          <div className="w-16 h-16 rounded-2xl bg-teal-50 border border-teal-200/80 text-teal-700 flex items-center justify-center font-bold text-lg shadow-sm shrink-0">
            <span className="material-symbols-outlined text-[32px]">person</span>
          </div>
        )}
        <div className="flex flex-col">
          <div className="flex items-center gap-space-xs">
            <h2 className="font-headline-md text-headline-md text-slate-900 font-bold">
              {doctorName}
            </h2>
            <span
              className="material-symbols-outlined text-teal-600 text-[18px] shrink-0"
              title="Verified Specialist"
            >
              verified
            </span>
          </div>
          <p className="font-body-md text-body-md text-slate-600 font-medium">
            {doctorSpecialization}
          </p>
        </div>
      </div>

      {/* Date, Time, Location Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-space-sm p-space-md bg-slate-50/80 border border-slate-100 rounded-xl mb-space-md">
        <div className="flex items-start gap-space-xs">
          <span className="material-symbols-outlined text-teal-700 text-[20px] mt-0.5">
            calendar_month
          </span>
          <div className="flex flex-col">
            <span className="font-label-sm text-label-sm text-slate-500">Date</span>
            <span className="font-label-md text-label-md text-slate-900 font-semibold">
              {formattedDate}
            </span>
          </div>
        </div>
        <div className="flex items-start gap-space-xs">
          <span className="material-symbols-outlined text-teal-700 text-[20px] mt-0.5">
            schedule
          </span>
          <div className="flex flex-col">
            <span className="font-label-sm text-label-sm text-slate-500">Time & Duration</span>
            <span className="font-label-md text-label-md text-slate-900 font-semibold">
              {timeRange}
            </span>
          </div>
        </div>
        <div className="flex items-start gap-space-xs">
          <span className="material-symbols-outlined text-teal-700 text-[20px] mt-0.5">
            pin_drop
          </span>
          <div className="flex flex-col">
            <span className="font-label-sm text-label-sm text-slate-500">Location</span>
            <span className="font-label-md text-label-md text-slate-900 font-semibold">
              MediFlow Clinic · Room 204
            </span>
          </div>
        </div>
      </div>

      {/* Visit Objective Note */}
      <div className="p-space-sm px-space-md rounded-xl bg-slate-50 border border-slate-200/70 mb-space-md flex items-center gap-space-xs text-slate-700 font-body-sm text-body-sm">
        <span className="material-symbols-outlined text-[18px] text-teal-700 flex-shrink-0">
          info
        </span>
        <span>
          <strong>Visit Objective:</strong> {appointmentReason}
        </span>
      </div>

      {/* Footer Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-space-xs">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-space-sm">
          <Link
            href="/appointments"
            className="inline-flex items-center justify-center gap-space-xs px-space-md py-2 bg-teal-600 hover:bg-teal-700 text-white font-label-md text-label-md rounded-xl transition-all shadow-sm"
          >
            <span>View Appointment Details</span>
            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
          </Link>
          <button
            type="button"
            className="inline-flex items-center justify-center gap-space-xs px-space-md py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/80 font-label-md text-label-md rounded-xl transition-all shadow-sm"
          >
            <span className="material-symbols-outlined text-[16px] text-slate-600">
              edit_calendar
            </span>
            <span>Add to Calendar</span>
          </button>
        </div>
        <Link
          href="/appointments"
          className="font-label-md text-label-md text-slate-600 hover:text-rose-600 transition-colors px-2 py-1 text-center sm:text-right"
        >
          Reschedule
        </Link>
      </div>
    </section>
  );
}
