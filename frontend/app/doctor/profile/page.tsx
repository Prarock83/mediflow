"use client";

import { scheduleEffect } from "@/lib/schedule-effect";

import { useEffect, useState, useCallback } from "react";
import DoctorLayout from "@/components/doctor/DoctorLayout";
import {
  DoctorProfile,
  NotificationItem,
  fetchDoctorMe,
  updateDoctorProfile,
  fetchPatientNotifications,
} from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { formatDoctorName } from "@/lib/format";

export default function DoctorProfilePage() {
  const { user } = useAuth();
  const [doctor, setDoctor] = useState<DoctorProfile | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [licenseNumber, setLicenseNumber] = useState("");
  const [experienceYears, setExperienceYears] = useState<number>(0);
  const [consultationFee, setConsultationFee] = useState<number>(0);
  const [bio, setBio] = useState("");

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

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

      setLicenseNumber(docProfile.licenseNumber || "");
      setExperienceYears(docProfile.experienceYears ?? 0);
      setConsultationFee(docProfile.consultationFee ?? 0);
      setBio(docProfile.bio || "");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load doctor profile.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => scheduleEffect(() => {
    loadData();
  }), [loadData]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    if (!licenseNumber.trim()) {
      setSaveError("License number is required.");
      return;
    }

    setSaving(true);
    try {
      const updated = await updateDoctorProfile({
        licenseNumber: licenseNumber.trim(),
        experienceYears: Number(experienceYears),
        consultationFee: Number(consultationFee),
        ...(bio.trim() && { bio: bio.trim() }),
      });
      setDoctor((prev) => ({
        ...updated,
        user: prev?.user || updated.user,
      }));
      setToast("Doctor profile updated successfully.");
      setTimeout(() => setToast(null), 4000);
    } catch (err: unknown) {
      setSaveError(
        err instanceof Error ? err.message : "Failed to update doctor profile."
      );
    } finally {
      setSaving(false);
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const displayName = doctor?.user
    ? formatDoctorName(doctor.user.firstName, doctor.user.lastName, false)
    : user?.name
      ? formatDoctorName(user.name, undefined, false)
      : "Doctor Profile";

  return (
    <DoctorLayout doctor={doctor} unreadNotificationsCount={unreadCount}>
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg border bg-teal-900 text-teal-100 border-teal-700 text-sm font-medium flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px]">check_circle</span>
          <span>{toast}</span>
        </div>
      )}

      <div className="max-w-3xl flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-bold font-headline-lg text-slate-900">
            Doctor Profile
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage your clinical credentials, consultation fee, and biography.
          </p>
        </div>

        {loading ? (
          <div className="h-80 bg-white rounded-2xl border border-slate-200/80 animate-pulse" />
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
        ) : (
          <form
            onSubmit={handleSave}
            className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-5"
          >
            <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
              <div className="w-14 h-14 rounded-full bg-teal-600 text-white font-bold text-lg flex items-center justify-center shrink-0">
                {displayName.replace(/^Dr\.\s*/i, "").slice(0, 2).toUpperCase() || "DR"}
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">{displayName}</h2>
                <p className="text-xs text-teal-700 font-semibold">
                  {doctor?.specialization?.name || "Medical Specialist"}
                </p>
                {user?.email && (
                  <p className="text-xs text-slate-500 mt-0.5">{user.email}</p>
                )}
              </div>
            </div>

            {saveError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium">
                {saveError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  License Number *
                </label>
                <input
                  type="text"
                  required
                  value={licenseNumber}
                  onChange={(e) => setLicenseNumber(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-sm text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  Specialization
                </label>
                <input
                  type="text"
                  disabled
                  value={doctor?.specialization?.name || "Assigned Specialty"}
                  className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-sm text-slate-500 cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  Years of Experience
                </label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  required
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-sm text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  Consultation Fee ($)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={consultationFee}
                  onChange={(e) => setConsultationFee(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-sm text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Professional Bio
              </label>
              <textarea
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Describe your clinical background and areas of focus..."
                className="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-sm text-slate-900"
              />
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-sm font-semibold shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {saving ? "Saving Changes..." : "Save Profile"}
              </button>
            </div>
          </form>
        )}
      </div>
    </DoctorLayout>
  );
}
