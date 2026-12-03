import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import DashboardStats from "./DashboardStats";

describe("DashboardStats", () => {
  it("shows a loading placeholder before stats arrive", () => {
    const { container } = render(<DashboardStats isLoading />);
    expect(container.querySelectorAll(".animate-pulse")).toHaveLength(4);
  });

  it("renders the supplied counts and captions", () => {
    render(
      <DashboardStats
        stats={{
          upcomingAppointmentsCount: 2,
          nextAppointmentText: "Today, 10:00 AM",
          medicalRecordsCount: 5,
          recordsUpdatedText: "Updated yesterday",
          activePrescriptionsCount: 1,
          unreadNotificationsCount: 3,
        }}
      />
    );

    expect(screen.getByText("Upcoming Appointments")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("Today, 10:00 AM")).toBeInTheDocument();
    expect(screen.getByText("Medical Records")).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();
    expect(screen.getByText("Active Prescriptions")).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.getByText("Notifications")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
  });
});
