import { describe, expect, it } from "vitest";
import { safeRolePath } from "./safe-redirect";

describe("safeRolePath", () => {
  it("keeps a patient on an internal patient path", () => {
    expect(safeRolePath("PATIENT", "/appointments/123")).toBe("/appointments/123");
  });

  it("rejects external and protocol-relative redirects", () => {
    expect(safeRolePath("PATIENT", "https://evil.example")).toBe("/dashboard");
    expect(safeRolePath("PATIENT", "//evil.example")).toBe("/dashboard");
    expect(safeRolePath("DOCTOR", "/doctor/../../admin")).toBe("/doctor/dashboard");
  });

  it("does not send a patient into another role's portal", () => {
    expect(safeRolePath("PATIENT", "/admin/users")).toBe("/dashboard");
    expect(safeRolePath("ADMIN", "/admin/audit-logs")).toBe("/admin/audit-logs");
  });
});
