import type { FrameScheduler } from "@/lib/engine";

/** The browser's clock and frame callbacks, for the engine's loop. */
export const browserFrames: FrameScheduler = {
  now: () => performance.now(),
  request: (callback) => requestAnimationFrame(callback),
  cancel: (handle) => cancelAnimationFrame(handle),
};
