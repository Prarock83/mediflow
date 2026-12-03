"use client";

import { scheduleEffect } from "@/lib/schedule-effect";

import { useEffect, useState, useCallback } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import {
  AdminPagination,
  AuditLogItem,
  fetchAdminAuditLogs,
  fetchAdminAuditLogById,
} from "@/lib/api";
import { formatActivityTimestamp } from "@/lib/format";

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [pagination, setPagination] = useState<AdminPagination>({
    page: 1,
    limit: 15,
    total: 0,
    totalPages: 1,
  });
  const [actionFilter, setActionFilter] = useState("");
  const [entityFilter, setEntityFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedLog, setSelectedLog] = useState<AuditLogItem | null>(null);

  const loadLogs = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetchAdminAuditLogs({
          page,
          limit: 15,
          ...(actionFilter.trim() && { action: actionFilter.trim() }),
          ...(entityFilter.trim() && { entity: entityFilter.trim() }),
          ...(dateFrom && { dateFrom }),
          ...(dateTo && { dateTo }),
        });
        setLogs(res.data || []);
        setPagination(res.pagination);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load audit logs.");
      } finally {
        setLoading(false);
      }
    },
    [actionFilter, entityFilter, dateFrom, dateTo]
  );

  useEffect(() => scheduleEffect(() => {
    loadLogs(1);
  }), [loadLogs]);

  const handleViewLog = async (id: string) => {
    try {
      const detail = await fetchAdminAuditLogById(id);
      setSelectedLog(detail);
    } catch (err) {
      console.error("Failed to load audit log detail:", err);
    }
  };

  return (
    <AdminLayout>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-bold font-headline-lg text-slate-900">
            Audit Logs
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Immutable security and clinical activity trail across MediFlow.
          </p>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            placeholder="Filter by action (e.g. CREATE_CONSULTATION)"
            className="px-3.5 py-2 bg-slate-50/70 border border-slate-200 rounded-xl text-xs"
          />
          <input
            type="text"
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value)}
            placeholder="Filter by entity (e.g. Appointment)"
            className="px-3.5 py-2 bg-slate-50/70 border border-slate-200 rounded-xl text-xs"
          />
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="px-3.5 py-2 bg-slate-50/70 border border-slate-200 rounded-xl text-xs"
            aria-label="Date from"
          />
          <div className="flex gap-2">
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="flex-1 min-w-0 px-3.5 py-2 bg-slate-50/70 border border-slate-200 rounded-xl text-xs"
              aria-label="Date to"
            />
            {(actionFilter || entityFilter || dateFrom || dateTo) && (
              <button
                onClick={() => {
                  setActionFilter("");
                  setEntityFilter("");
                  setDateFrom("");
                  setDateTo("");
                }}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-3 animate-pulse">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-14 bg-slate-100 rounded-xl" />
            ))}
          </div>
        ) : error ? (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-8 text-center">
            <p className="text-rose-700 font-semibold mb-3">{error}</p>
            <button
              onClick={() => loadLogs(pagination.page)}
              className="px-5 py-2 bg-teal-600 text-white rounded-xl text-sm font-semibold cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : logs.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center">
            <span className="material-symbols-outlined text-4xl text-slate-300 mb-2">
              receipt_long
            </span>
            <h3 className="text-base font-bold text-slate-800">No audit logs found</h3>
            <p className="text-sm text-slate-500 mt-1">
              No audit entries match the selected filters.
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
            <div className="divide-y divide-slate-100">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/60"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200">
                        {log.action}
                      </span>
                      <span className="text-xs font-semibold text-slate-700">
                        {log.entity}
                      </span>
                      <span className="text-xs text-slate-400">
                        {formatActivityTimestamp(log.createdAt)}
                      </span>
                    </div>
                    {log.details && (
                      <p className="text-xs text-slate-600 mt-1">{log.details}</p>
                    )}
                    {log.user && (
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Actor: {log.user.firstName} {log.user.lastName} ({log.user.role})
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => handleViewLog(log.id)}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shrink-0 cursor-pointer"
                  >
                    Inspect
                  </button>
                </div>
              ))}
            </div>

            {pagination.totalPages > 1 && (
              <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                <span>
                  Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
                </span>
                <div className="flex gap-2">
                  <button
                    disabled={pagination.page <= 1}
                    onClick={() => loadLogs(pagination.page - 1)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40 cursor-pointer"
                  >
                    Previous
                  </button>
                  <button
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => loadLogs(pagination.page + 1)}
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

      {selectedLog && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">Audit Event Details</h3>
              <button
                onClick={() => setSelectedLog(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="py-4 space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Action</span>
                <span className="font-bold text-teal-800">{selectedLog.action}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Entity</span>
                <span className="font-semibold text-slate-900">{selectedLog.entity}</span>
              </div>
              {selectedLog.entityId && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Entity ID</span>
                  <span className="font-mono text-xs text-slate-700">
                    {selectedLog.entityId}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">Timestamp</span>
                <span className="text-slate-800">
                  {new Date(selectedLog.createdAt).toLocaleString()}
                </span>
              </div>
              {selectedLog.user && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Actor</span>
                  <span className="text-slate-800">
                    {selectedLog.user.firstName} {selectedLog.user.lastName} (
                    {selectedLog.user.email})
                  </span>
                </div>
              )}
              {selectedLog.details && (
                <div>
                  <span className="text-slate-500 block mb-1">Details</span>
                  <p className="text-slate-800 bg-slate-50 p-3 rounded-xl border border-slate-200/70 text-xs">
                    {selectedLog.details}
                  </p>
                </div>
              )}
            </div>
            <div className="pt-3 flex justify-end">
              <button
                onClick={() => setSelectedLog(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-sm font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
