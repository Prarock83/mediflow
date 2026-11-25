"use client";

import Link from "next/link";

export interface ActivityItem {
  id: string;
  title: string;
  timestamp: string;
  description: string;
  icon: string;
  bgColor: string;
  borderColor: string;
  textColor: string;
}

interface RecentActivityProps {
  activities?: ActivityItem[];
  isLoading?: boolean;
}

export default function RecentActivity({
  activities = [],
  isLoading = false,
}: RecentActivityProps) {
  return (
    <section className="bg-white rounded-2xl p-space-lg flex flex-col gap-space-md border border-slate-200/80 shadow-sm">
      <div className="flex items-center justify-between pb-space-xs border-b border-slate-100">
        <div className="flex items-center gap-space-xs">
          <span className="material-symbols-outlined text-teal-700 text-[20px]">
            history
          </span>
          <h3 className="font-headline-sm text-headline-sm text-slate-900 font-bold">
            Recent Medical Activity
          </h3>
        </div>
        <Link
          href="/medical-records"
          className="font-label-sm text-label-sm text-teal-700 hover:text-teal-800 flex items-center gap-1 font-semibold"
        >
          <span>View Full Records</span>
          <span className="material-symbols-outlined text-[14px]">chevron_right</span>
        </Link>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-space-sm pt-space-xs">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-start gap-space-md p-2 animate-pulse">
              <div className="w-9 h-9 rounded-xl bg-slate-100 shrink-0" />
              <div className="flex-1 flex flex-col gap-2">
                <div className="h-4 bg-slate-200 rounded w-40" />
                <div className="h-3 bg-slate-100 rounded w-64" />
              </div>
            </div>
          ))}
        </div>
      ) : activities.length === 0 ? (
        <div className="py-8 px-4 text-center flex flex-col items-center justify-center">
          <div className="w-11 h-11 rounded-xl bg-slate-50 border border-slate-200/70 text-slate-400 flex items-center justify-center mb-2.5">
            <span className="material-symbols-outlined text-[22px]">history</span>
          </div>
          <p className="font-label-md text-label-md text-slate-800 font-semibold">
            No Recent Medical Activity
          </p>
          <p className="font-body-sm text-body-sm text-slate-500 mt-1 max-w-sm">
            Your appointments, prescriptions, medical records, and updates will appear here once recorded.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-space-sm pt-space-xs">
          {activities.map((item) => (
            <div
              key={item.id}
              className="flex items-start gap-space-md p-2 rounded-xl hover:bg-slate-50 transition-colors"
            >
              <div
                className={`w-9 h-9 rounded-xl ${item.bgColor} border ${item.borderColor} flex items-center justify-center ${item.textColor} flex-shrink-0 mt-0.5 shadow-sm`}
              >
                <span className="material-symbols-outlined text-[18px]">
                  {item.icon}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-space-sm">
                  <span className="font-label-md text-label-md text-slate-900 font-semibold truncate">
                    {item.title}
                  </span>
                  <span className="font-label-sm text-label-sm text-slate-400 flex-shrink-0">
                    {item.timestamp}
                  </span>
                </div>
                <p className="font-body-sm text-body-sm text-slate-600 mt-0.5">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
