import { describe, expect, it } from "vitest";
import { errorMessage } from "./errors";

describe("errorMessage", () => {
  it("returns the error message when one is present", () => {
    expect(errorMessage(new Error("Slot already booked"), "fallback")).toBe(
      "Slot already booked"
    );
  });

  it("returns the fallback for non-error values", () => {
    expect(errorMessage("nope", "fallback")).toBe("fallback");
    expect(errorMessage(null, "fallback")).toBe("fallback");
  });
});
