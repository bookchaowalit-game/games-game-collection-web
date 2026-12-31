/**
 * The arcade's shared engine: a fixed time step loop, collision helpers and input state.
 * Nothing here touches the DOM; the browser's clock and frame callbacks are passed in.
 */

/** The most game time one frame may add, so a long pause (a hidden tab) does not make the game jump. */
export const MAX_FRAME_MS = 50;

/** Advances the game by exactly one step. Return false to stop the loop. */
export type Step = () => boolean;

export type FixedStepOptions = {
  stepMs: number;
  step: Step;
  maxFrameMs?: number;
};

/**
 * Turns frames of any length into whole steps. Time is totalled before it is divided into steps,
 * so the step count depends on how much time passed and not on how it was cut into frames.
 */
export function createFixedStep({ stepMs, step, maxFrameMs = MAX_FRAME_MS }: FixedStepOptions) {
  let time = 0;
  let done = 0;
  let running = true;

  return (frameMs: number): { steps: number; running: boolean } => {
    time += Math.min(Math.max(frameMs, 0), maxFrameMs);
    // The margin absorbs floating point error in sums such as 60 × (1000 / 60).
    const due = Math.floor(time / stepMs + 1e-6);
    let steps = 0;

    while (running && done < due) {
      done += 1;
      steps += 1;
      running = step();
    }

    return { steps, running };
  };
}

export type FrameScheduler = {
  now: () => number;
  request: (callback: (now: number) => void) => number;
  cancel: (handle: number) => void;
};

export type LoopOptions = FixedStepOptions & {
  scheduler: FrameScheduler;
  /** Called after each frame that ran at least one step. */
  render: () => void;
};

/** Runs the fixed step on the scheduler's frames. Returns the function that stops it. */
export function startLoop({ scheduler, render, ...options }: LoopOptions): () => void {
  const advance = createFixedStep(options);
  let previous = scheduler.now();
  let stopped = false;
  let handle = 0;

  const frame = (now: number) => {
    if (stopped) {
      return;
    }

    const { steps, running } = advance(now - previous);
    previous = now;

    if (steps > 0) {
      render();
    }

    if (running) {
      handle = scheduler.request(frame);
    }
  };

  handle = scheduler.request(frame);

  return () => {
    stopped = true;
    scheduler.cancel(handle);
  };
}

/** A square hit box: `x`/`y` is its centre. */
export type Box = { x: number; y: number; size: number };

/** Axis-aligned overlap. Boxes that only touch do not overlap. */
export function overlapsBox(first: Box, second: Box): boolean {
  const reach = (first.size + second.size) / 2;

  return Math.abs(first.x - second.x) < reach && Math.abs(first.y - second.y) < reach;
}

/** Whether the cell at column `x`, row `y` is on a grid of `width` by `height` cells. */
export function isInGrid(x: number, y: number, width: number, height: number): boolean {
  return x >= 0 && x < width && y >= 0 && y < height;
}

/** Keys, in lower case, and what each one means to a game. */
export type KeyBindings<Action> = Readonly<Record<string, Action>>;

export function actionForKey<Action>(bindings: KeyBindings<Action>, key: string): Action | undefined {
  const name = key.toLowerCase();

  return Object.hasOwn(bindings, name) ? bindings[name] : undefined;
}

/** Which keys are held. An action stays held until every key bound to it is released. */
export function createInputState<Action>(bindings: KeyBindings<Action>) {
  const keys = new Set<string>();
  const isHeld = (action: Action) => [...keys].some((key) => bindings[key] === action);

  return {
    /** Returns the key's action, or undefined for a key the game does not use. */
    press(key: string): Action | undefined {
      const action = actionForKey(bindings, key);

      if (action !== undefined) {
        keys.add(key.toLowerCase());
      }

      return action;
    },
    release(key: string): void {
      keys.delete(key.toLowerCase());
    },
    isHeld,
    /** -1, 0 or 1 from a pair of opposite actions. */
    axis(negative: Action, positive: Action): number {
      return Number(isHeld(positive)) - Number(isHeld(negative));
    },
  };
}
