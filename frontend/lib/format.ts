/**
 * Normalizes a doctor's display name so "Dr." and ", MD" are never duplicated.
 */
export function formatDoctorName(
  firstName?: string,
  lastName?: string,
  includeMd = true
): string {
  const rawFull = [firstName, lastName]
    .filter((part): part is string => Boolean(part && part.trim()))
    .join(" ")
    .trim();

  if (!rawFull) {
    return includeMd ? "Dr. Specialist, MD" : "Dr. Specialist";
  }

  const withoutPrefix = rawFull.replace(/^(dr\.?\s*)+/i, "").trim();
  const withoutSuffix = withoutPrefix.replace(/,?\s*m\.?d\.?$/i, "").trim();
  const baseName = withoutSuffix || "Specialist";

  return includeMd ? `Dr. ${baseName}, MD` : `Dr. ${baseName}`;
}

/**
 * Formats an ISO timestamp or HH:mm string into readable local time (e.g. "10:00 AM").
 */
export function formatLocalTime(value?: string): string {
  if (!value) return "";

  const parsed = new Date(value);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  }

  const hhmmMatch = value.match(/^(\d{1,2}):(\d{2})/);
  if (hhmmMatch) {
    const hours = Number(hhmmMatch[1]);
    const minutes = Number(hhmmMatch[2]);
    const d = new Date();
    d.setHours(hours, minutes, 0, 0);
    return d.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  }

  return value;
}

/**
 * Formats an appointment start and end time into a readable local range.
 */
export function formatTimeRange(startTime?: string, endTime?: string): string {
  const start = formatLocalTime(startTime);
  const end = formatLocalTime(endTime);
  if (start && end) return `${start} – ${end}`;
  return start || end || "Time TBD";
}

/**
 * Formats an ISO date/timestamp into a concise relative or local date/time label.
 */
export function formatActivityTimestamp(value?: string): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins >= 0 && diffMins < 1) return "Just now";
  if (diffMins >= 1 && diffMins < 60) return `${diffMins}m ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours >= 1 && diffHours < 24) return `${diffHours}h ago`;

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
