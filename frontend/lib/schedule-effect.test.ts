import { afterEach, describe, expect, it, vi } from "vitest";
import { scheduleEffect } from "./schedule-effect";

describe("scheduleEffect", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("runs the task after the current turn", () => {
    vi.useFakeTimers();
    const task = vi.fn();

    scheduleEffect(task);

    expect(task).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(task).toHaveBeenCalledOnce();
  });

  it("cancels a task that has not run yet", () => {
    vi.useFakeTimers();
    const task = vi.fn();
    const cancel = scheduleEffect(task);

    cancel();
    vi.runAllTimers();

    expect(task).not.toHaveBeenCalled();
  });

  it("calls the cleanup returned by the task", () => {
    vi.useFakeTimers();
    const cleanup = vi.fn();
    const cancel = scheduleEffect(() => cleanup);

    vi.runAllTimers();
    cancel();

    expect(cleanup).toHaveBeenCalledOnce();
  });
});
