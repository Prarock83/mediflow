"use client";

import { scheduleEffect } from "@/lib/schedule-effect";

import { useEffect, useState, useCallback } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import {
  AdminPagination,
  AdminPatient,
  fetchAdminPatients,
  fetchAdminPatientById,
  updateAdminPatientStatus,
} from "@/lib/api";

export default function AdminPatientsPage() {
  const [patients, setPatients] = useState<AdminPatient[]>([]);
  const [pagination, setPagination] = useState<AdminPagination>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [genderFilter, setGenderFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedPatient, setSelectedPatient] = useState<AdminPatient | null>(null);
  const [confirmToggle, setConfirmToggle] = useState<AdminPatient | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(
    null
  );

  const showToast = (type: "success" | "error", message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const loadPatients = useCallback(async (page = 1) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminPatients({
        page,
        limit: 10,
        ...(searchQuery.trim() && { search: searchQuery.trim() }),
        ...(genderFilter && { gender: genderFilter }),
      });
      setPatients(res.data || []);
      setPagination(res.pagination);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load patients.");
    } finally {
      setLoading(false);
    }
  }, [searchQuery, genderFilter]);

  useEffect(() => scheduleEffect(() => {
    loadPatients(1);
  }), [loadPatients]);

  const handleToggleStatus = async (patient: AdminPatient) => {
    const nextActive = !(patient.user?.isActive ?? true);
    setUpdatingId(patient.id);
    try {
      const updated = await updateAdminPatientStatus(patient.id, nextActive);
      setPatients((prev) => prev.map((p) => (p.id === patient.id ? updated : p)));
      if (selectedPatient?.id === patient.id) setSelectedPatient(updated);
      setConfirmToggle(null);
      showToast(
        "success",
        `Patient account ${nextActive ? "activated" : "deactivated"} successfully.`
      );
    } catch (err: unknown) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Failed to update patient status."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleViewDetail = async (id: string) => {
    try {
      const detail = await fetchAdminPatientById(id);
      setSelectedPatient(detail);
    } catch (err: unknown) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Unable to load patient details."
      );
    }
  };

  return (
    <AdminLayout
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Search patients by name or email..."
    >
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium flex items-center gap-2 ${
            toast.type === "success"
              ? "bg-teal-900 text-teal-100 border-teal-700"
              : "bg-rose-900 text-rose-100 border-rose-700"
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">
            {toast.type === "success" ? "check_circle" : "error"}
          </span>
          <span>{toast.message}</span>
        </div>
      )}

      <div className="flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold font-headline-lg text-slate-900">
              Patient Management
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Review patient accounts and manage activation status.
            </p>
          </div>
          <select
            value={genderFilter}
            onChange={(e) => setGenderFilter(e.target.value)}
            className="px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 w-fit"
            aria-label="Filter by gender"
          >
            <option value="">All Genders</option>
            <option value="Female">Female</option>
            <option value="Male">Male</option>
            <option value="Other">Other</option>
          </select>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-3 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-slate-100 rounded-xl" />
            ))}
          </div>
        ) : error ? (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-8 text-center">
            <p className="text-rose-700 font-semibold mb-3">{error}</p>
            <button
              onClick={() => loadPatients(pagination.page)}
              className="px-5 py-2 bg-teal-600 text-white rounded-xl text-sm font-semibold cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : patients.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center">
            <span className="material-symbols-outlined text-4xl text-slate-300 mb-2">
              groups
            </span>
            <h3 className="text-base font-bold text-slate-800">No patients found</h3>
            <p className="text-sm text-slate-500 mt-1">
              No patient records match your filters.
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200/70 text-xs uppercase text-slate-500 font-semibold">
                  <tr>
                    <th className="py-3.5 px-5">Patient</th>
                    <th className="py-3.5 px-4">Gender</th>
                    <th className="py-3.5 px-4">Blood Group</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {patients.map((pat) => {
                    const isActive = pat.user?.isActive ?? true;
                    const pName = pat.user
                      ? `${pat.user.firstName} ${pat.user.lastName}`
                      : "Patient";
                    return (
                      <tr key={pat.id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 px-5">
                          <p className="font-semibold text-slate-900">{pName}</p>
                          <p className="text-xs text-slate-500">{pat.user?.email}</p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-700">
                          {pat.gender || "—"}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-semibold text-slate-700">
                          {pat.bloodGroup || "—"}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                              isActive
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-rose-50 text-rose-700 border-rose-200"
                            }`}
                          >
                            {isActive ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right space-x-2">
                          <button
                            onClick={() => handleViewDetail(pat.id)}
                            className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
                          >
                            Details
                          </button>
                          <button
                            disabled={updatingId === pat.id}
                            onClick={() => setConfirmToggle(pat)}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer disabled:opacity-50 ${
                              isActive
                                ? "border-rose-200 text-rose-700 hover:bg-rose-50"
                                : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                            }`}
                          >
                            {isActive ? "Deactivate" : "Activate"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {pagination.totalPages > 1 && (
              <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                <span>
                  Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
                </span>
                <div className="flex gap-2">
                  <button
                    disabled={pagination.page <= 1}
                    onClick={() => loadPatients(pagination.page - 1)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40 cursor-pointer"
                  >
                    Previous
                  </button>
                  <button
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => loadPatients(pagination.page + 1)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Patient Details Modal */}
      {selectedPatient && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">
                {selectedPatient.user
                  ? `${selectedPatient.user.firstName} ${selectedPatient.user.lastName}`
                  : "Patient Details"}
              </h3>
              <button
                onClick={() => setSelectedPatient(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="py-4 space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Email</span>
                <span className="text-slate-800">{selectedPatient.user?.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Gender</span>
                <span className="text-slate-800">{selectedPatient.gender || "—"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Blood Group</span>
                <span className="font-semibold text-slate-800">
                  {selectedPatient.bloodGroup || "—"}
                </span>
              </div>
              {selectedPatient.address && (
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">Address</span>
                  <span className="text-slate-800 text-right">
                    {selectedPatient.address}
                  </span>
                </div>
              )}
              {selectedPatient.emergencyContact && (
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">Emergency Contact</span>
                  <span className="text-slate-800 text-right">
                    {selectedPatient.emergencyContact}
                  </span>
                </div>
              )}
            </div>
            <div className="pt-3 flex justify-end">
              <button
                onClick={() => setSelectedPatient(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-sm font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Activation Confirmation Dialog */}
      {confirmToggle && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">
              {confirmToggle.user?.isActive ? "Deactivate" : "Activate"} Patient Account
            </h3>
            <p className="text-sm text-slate-600 mt-2">
              Are you sure you want to{" "}
              <span className="font-semibold text-slate-900">
                {confirmToggle.user?.isActive ? "deactivate" : "activate"}
              </span>{" "}
              {confirmToggle.user
                ? `${confirmToggle.user.firstName} ${confirmToggle.user.lastName}`
                : "this patient"}
              ?
            </p>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                onClick={() => setConfirmToggle(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                disabled={updatingId === confirmToggle.id}
                onClick={() => handleToggleStatus(confirmToggle)}
                className={`px-4 py-2 rounded-xl text-white text-sm font-semibold disabled:opacity-50 cursor-pointer ${
                  confirmToggle.user?.isActive
                    ? "bg-rose-600 hover:bg-rose-700"
                    : "bg-emerald-600 hover:bg-emerald-700"
                }`}
              >
                {updatingId === confirmToggle.id
                  ? "Updating..."
                  : confirmToggle.user?.isActive
                    ? "Deactivate"
                    : "Activate"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
