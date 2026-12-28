// @vitest-environment happy-dom
// Characterization tests: how the games behave on screen, recorded before they moved to lib/engine.ts.
import { act, type ComponentType } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import NeonHarvestGame from "@/app/games/neon-harvest/game-client";
import PrismDriftGame from "@/app/games/prism-drift/game-client";
import PulseParadeGame from "@/app/games/pulse-parade/game-client";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLDivElement;
let clock = 0;
let frames = new Map<number, FrameRequestCallback>();
let nextFrameId = 1;

beforeEach(() => {
  clock = 0;
  frames = new Map();
  vi.spyOn(performance, "now").mockImplementation(() => clock);
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    frames.set(nextFrameId, callback);
    return nextFrameId++;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const mount = (Game: ComponentType) => act(() => root.render(<Game />));
const key = (type: "keydown" | "keyup", name: string, init: KeyboardEventInit = {}) =>
  act(() => {
    document.body.dispatchEvent(new KeyboardEvent(type, { key: name, bubbles: true, ...init }));
  });

/** One browser frame that arrives `ms` after the previous one. */
function frame(ms: number) {
  clock += ms;
  const due = [...frames.values()];
  frames.clear();
  act(() => due.forEach((callback) => callback(clock)));
}

/** `seconds` of play at a steady frame rate. */
function play(seconds: number, fps = 60) {
  for (let index = 0; index < Math.round(seconds * fps); index += 1) frame(1000 / fps);
}

const text = () => host.textContent ?? "";
const player = () => {
  const style = host.querySelector<HTMLElement>(".neon-player")!.style;
  return { x: parseFloat(style.left), y: parseFloat(style.top) };
};

describe("Neon Harvest on screen", () => {
  beforeEach(() => {
    mount(NeonHarvestGame);
    key("keydown", "Enter");
  });

  it("moves 32 board units a second", () => {
    key("keydown", "ArrowRight");
    play(1);
    expect(player().x).toBeCloseTo(82, 6);
    expect(player().y).toBe(88);
  });

  it("moves no faster on a diagonal and stops at the board edge", () => {
    key("keydown", "w");
    key("keydown", "a");
    play(0.5);
    expect(player().x).toBeCloseTo(50 - 16 / Math.SQRT2, 6);
    expect(player().y).toBeCloseTo(88 - 16 / Math.SQRT2, 6);
    key("keyup", "w");
    key("keyup", "a");
    key("keydown", "s");
    play(2);
    expect(player().y).toBe(96.5);
  });

  it("keeps moving while a second key for the same direction is still held", () => {
    key("keydown", "d");
    key("keydown", "ArrowRight");
    key("keyup", "d");
    play(0.5);
    expect(player().x).toBeCloseTo(66, 6);
    key("keyup", "ArrowRight");
    play(0.5);
    expect(player().x).toBeCloseTo(66, 6);
  });

  it("collects the first spark in the 16th frame of running right", () => {
    key("keydown", "ArrowRight");
    for (let index = 0; index < 15; index += 1) frame(1000 / 60);
    expect(text()).toContain("0/12");
    frame(1000 / 60);
    expect(text()).toContain("1/12");
  });

  it("advances at most 50 ms after a long pause", () => {
    key("keydown", "ArrowRight");
    frame(10_000);
    expect(player().x).toBeCloseTo(51.6, 6);
    expect(text()).toContain("45s");
  });
});

describe("Pulse Parade on screen", () => {
  beforeEach(() => {
    mount(PulseParadeGame);
    key("keydown", " ");
  });

  it.each([
    [1000, "PERFECT"],
    [1090, "PERFECT"],
    [1091, "GOOD"],
    [770, "GOOD"],
    [769, "WAIT FOR THE BEAT"],
  ])("judges a press %i ms into the set as %s", (at, judgement) => {
    for (let left = at; left > 0; left -= 10) frame(Math.min(left, 10));
    key("keydown", "a");
    expect(host.querySelector(".pulse-feedback")!.textContent).toBe(judgement);
  });

  it("misses a note 231 ms after it, not at 230 ms", () => {
    for (let at = 0; at < 1230; at += 10) frame(10);
    expect(host.querySelector(".pulse-feedback")!.textContent).toBe("WAIT FOR THE BEAT");
    frame(1);
    expect(host.querySelector(".pulse-feedback")!.textContent).toBe("MISS");
  });

  it("ends the set after 9.8 seconds", () => {
    play(9.7);
    expect(text()).not.toContain("BEAT LOST");
    play(0.2);
    expect(text()).toContain("BEAT LOST");
  });
});

describe("Three Prism Run on screen", () => {
  beforeEach(() => mount(PrismDriftGame));

  const moves = () => host.querySelectorAll(".game-hud strong")[1].textContent;

  it("takes arrows and WASD, ignores modified keys and resets on R", () => {
    key("keydown", "ArrowUp", { ctrlKey: true });
    expect(moves()).toBe("0");
    key("keydown", "W");
    key("keydown", "d");
    expect(moves()).toBe("2");
    expect(text()).toContain("1/3");
    key("keydown", "r");
    expect(moves()).toBe("0");
    expect(text()).toContain("0/3");
  });
});

describe("Pulse Parade after a long pause", () => {
  it("carries on from where it was instead of jumping to the end", () => {
    mount(PulseParadeGame);
    key("keydown", " ");
    for (let at = 0; at < 1000; at += 10) frame(10);
    frame(60_000);
    expect(text()).not.toContain("BEAT LOST");
    key("keydown", "a");
    expect(host.querySelector(".pulse-feedback")!.textContent).toBe("PERFECT");
  });
});
