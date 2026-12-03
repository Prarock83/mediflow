import { describe, expect, it } from "vitest";
import { formatDoctorName, formatLocalTime, formatTimeRange } from "./format";

describe("formatDoctorName", () => {
  it("adds a single Dr. prefix and MD suffix", () => {
    expect(formatDoctorName("Sarah", "Wilson")).toBe("Dr. Sarah Wilson, MD");
  });

  it("does not duplicate an existing prefix or suffix", () => {
    expect(formatDoctorName("Dr. Sarah", "Wilson, MD")).toBe("Dr. Sarah Wilson, MD");
  });

  it("can omit the MD suffix", () => {
    expect(formatDoctorName("Sarah", "Wilson", false)).toBe("Dr. Sarah Wilson");
  });

  it("falls back when both names are empty", () => {
    expect(formatDoctorName("", "  ")).toBe("Dr. Specialist, MD");
    expect(formatDoctorName(undefined, undefined, false)).toBe("Dr. Specialist");
  });
});

describe("formatLocalTime", () => {
  it("formats an HH:mm value", () => {
    expect(formatLocalTime("09:05")).toMatch(/9:05/);
  });

  it("returns an empty string for missing input", () => {
    expect(formatLocalTime()).toBe("");
  });
});

describe("formatTimeRange", () => {
  it("joins a start and end time", () => {
    expect(formatTimeRange("09:00", "09:30")).toContain("–");
  });

  it("uses a placeholder when both times are missing", () => {
    expect(formatTimeRange()).toBe("Time TBD");
  });
});
