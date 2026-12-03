/**
 * Runs an effect callback after the current commit, outside the synchronous
 * effect body. React's hooks lint rule rejects setState that runs in that
 * synchronous window. The returned function cancels the scheduled run and
 * invokes any cleanup the task itself returned.
 */
export function scheduleEffect(task: () => void | (() => void)): () => void {
  let cleanup: void | (() => void);
  let cancelled = false;

  const timer = setTimeout(() => {
    if (cancelled) return;
    const result = task();
    if (typeof result === "function") {
      cleanup = result;
    }
  }, 0);

  return () => {
    cancelled = true;
    clearTimeout(timer);
    cleanup?.();
  };
}
