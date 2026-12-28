import assert from "node:assert/strict";
import { describe, it } from "vitest";
import {
  MAX_FRAME_MS,
  actionForKey,
  createFixedStep,
  createInputState,
  isInGrid,
  overlapsBox,
  startLoop,
  type FrameScheduler,
} from "../lib/engine.ts";
import { STEP_SECONDS, startHarvestRound, stepHarvest, type Vector } from "../lib/neon-harvest.ts";
import { hitPulse, startPulse, tickPulse, type NoteLane } from "../lib/pulse-parade.ts";

const RATES = [30, 60, 144];

/**
 * Runs `step` for `seconds` at a frame rate. `input` is read once per frame, as in a browser.
 * The inputs below change on sixths of a second, where all three rates have a frame boundary.
 */
function run(fps: number, seconds: number, stepMs: number, input: (time: number) => void, step: () => boolean) {
  const advance = createFixedStep({ stepMs, step });
  let steps = 0;

  for (let frame = 0; frame < Math.round(seconds * fps); frame += 1) {
    input(frame / fps);
    steps += advance(1000 / fps).steps;
  }

  return steps;
}

describe("fixed time step", () => {
  it("runs the same number of steps for the same time at 30, 60 and 144 fps", () => {
    for (const fps of RATES) {
      assert.equal(run(fps, 10, STEP_SECONDS * 1000, () => {}, () => true), 2400, `${fps} fps`);
    }
  });

  it("caps what one frame may add and ignores time running backwards", () => {
    const advance = createFixedStep({ stepMs: 1, step: () => true });

    assert.equal(advance(60_000).steps, MAX_FRAME_MS);
    assert.equal(advance(-20).steps, 0);
    assert.equal(advance(10).steps, 10);
  });

  it("stops at the step that returns false", () => {
    let count = 0;
    const advance = createFixedStep({ stepMs: 1, step: () => ++count < 3 });

    assert.deepEqual(advance(10), { steps: 3, running: false });
    assert.deepEqual(advance(10), { steps: 0, running: false });
  });

  it("draws after frames that stepped, and stops when told or when the step ends it", () => {
    const queue: ((now: number) => void)[] = [];
    let cancelled = 0;
    const scheduler: FrameScheduler = {
      now: () => 0,
      request: (next) => {
        queue.push(next);
        return 1;
      },
      cancel: () => (cancelled += 1),
    };
    const send = (now: number) => queue.shift()?.(now);
    let steps = 0;
    let draws = 0;
    const options = { scheduler, stepMs: 10, render: () => (draws += 1) };

    startLoop({ ...options, step: () => ++steps < 2 });
    send(4);
    assert.equal(draws, 0);
    send(24);
    assert.equal(draws, 1);
    assert.equal(queue.length, 0);

    const stop = startLoop({ ...options, step: () => true });
    stop();
    send(100); // A frame already on its way is ignored.
    assert.equal(cancelled, 1);
    assert.equal(draws, 1);
  });
});

describe("the same inputs at any frame rate", () => {
  it("plays the same Neon Harvest round at 30, 60 and 144 fps", () => {
    const script = (time: number): Vector => {
      if (time < 0.5) return { x: 1, y: 0 };
      if (time < 1) return { x: -1, y: -1 };
      if (time < 2) return { x: 0, y: -1 };
      return { x: 1, y: 1 };
    };
    const rounds = RATES.map((fps) => {
      let round = startHarvestRound();
      let direction: Vector = { x: 0, y: 0 };

      run(fps, 3, STEP_SECONDS * 1000, (time) => (direction = script(time + 1e-9)), () => {
        round = stepHarvest(round, direction);
        return round.outcome === "playing";
      });

      return round;
    });

    assert.ok(rounds[0].collected.size > 0);
    assert.deepEqual(rounds[1], rounds[0]);
    assert.deepEqual(rounds[2], rounds[0]);
  });

  it("scores the same Pulse Parade set at 30, 60 and 144 fps", () => {
    const presses: [number, NoteLane][] = [[1, 0], [1.5 + 1 / 3, 1], [2.5, 2], [3, 0]];
    const sets = RATES.map((fps) => {
      let state = startPulse();
      const waiting = [...presses];

      run(fps, 10, 1, (time) => {
        if (waiting.length && time + 1e-9 >= waiting[0][0]) {
          state = hitPulse(state, waiting.shift()![1]);
        }
      }, () => {
        state = tickPulse(state, state.elapsedMs + 1);
        return state.phase === "playing";
      });

      return state;
    });

    assert.equal(sets[0].hits, 3);
    assert.equal(sets[0].phase, "lost");
    assert.deepEqual(sets[1], sets[0]);
    assert.deepEqual(sets[2], sets[0]);
  });
});

describe("collision helpers", () => {
  it("overlaps boxes only when they cross, not when they touch", () => {
    assert.equal(overlapsBox({ x: 0, y: 0, size: 2 }, { x: 2, y: 0, size: 2 }), false);
    assert.equal(overlapsBox({ x: 0, y: 0, size: 2 }, { x: 1.999, y: 1.999, size: 2 }), true);
  });

  it("knows which cells are on a grid", () => {
    assert.equal(isInGrid(0, 0, 9, 7), true);
    assert.equal(isInGrid(8, 6, 9, 7), true);
    for (const [x, y] of [[-1, 0], [0, -1], [9, 0], [0, 7]]) {
      assert.equal(isInGrid(x, y, 9, 7), false);
    }
  });
});

describe("input state", () => {
  const bindings = { a: "left", arrowleft: "left", d: "right" };

  it("maps keys without caring about case, and ignores other keys", () => {
    assert.equal(actionForKey(bindings, "ArrowLeft"), "left");
    assert.equal(actionForKey(bindings, "q"), undefined);
    assert.equal(actionForKey(bindings, "constructor"), undefined);
  });

  it("holds an action until all of its keys are released", () => {
    const input = createInputState(bindings);

    assert.equal(input.press("q"), undefined);
    input.press("A");
    input.press("ArrowLeft");
    input.release("a");
    assert.equal(input.isHeld("left"), true);
    assert.equal(input.axis("left", "right"), -1);
    input.press("d");
    assert.equal(input.axis("left", "right"), 0);
    input.release("arrowleft");
    assert.equal(input.axis("left", "right"), 1);
  });
});
