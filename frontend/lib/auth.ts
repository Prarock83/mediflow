export interface PatientUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  patientIdNumber?: string;
  avatarUrl?: string;
}

export function getAuthenticatedUser(): PatientUser {
  if (typeof window !== "undefined") {
    try {
      const stored = localStorage.getItem("mediflow_user");
      if (stored) {
        const parsed = JSON.parse(stored);
        const nameParts = (parsed.name || "").trim().split(/\s+/);
        const firstName = nameParts[0] || "Elena";
        const lastName = nameParts.slice(1).join(" ") || "Vance";
        return {
          id: parsed.id || "pat-default-uuid",
          firstName,
          lastName,
          email: parsed.email || "elena.vance@mediflow.com",
          role: parsed.role || "PATIENT",
          patientIdNumber: parsed.id
            ? `MV-${parsed.id.replace(/-/g, "").slice(0, 4).toUpperCase()}`
            : "MV-8921",
        };
      }
    } catch {
      // Fallback
    }
  }

  return {
    id: "pat-default-uuid",
    firstName: "Elena",
    lastName: "Vance",
    email: "elena.vance@mediflow.com",
    role: "PATIENT",
    patientIdNumber: "MV-8921",
  };
}
