import test from "node:test";
import assert from "node:assert/strict";
import { createWaveforms } from "../waveforms.js";

test("waveform painting is capped and pauses outside the simulator", () => {
  const previous = {
    document: globalThis.document,
    window: globalThis.window,
    ResizeObserver: globalThis.ResizeObserver,
    requestAnimationFrame: globalThis.requestAnimationFrame,
    cancelAnimationFrame: globalThis.cancelAnimationFrame,
  };
  let paints = 0;
  let nextFrame;
  const context = new Proxy({}, { get: (target, property) => target[property] ?? (property === "measureText" ? () => ({ width: 10 }) : () => {}) });
  context.clearRect = () => { paints++; };
  const canvases = Array.from({ length: 3 }, () => ({ clientWidth: 400, clientHeight: 120, width: 0, height: 0, getContext: () => context }));
  const simulator = { hidden: false };
  globalThis.document = { hidden: false, querySelector: selector => selector === "#simulator-view" ? simulator : canvases[["#pressure-chart", "#flow-chart", "#volume-chart"].indexOf(selector)] };
  globalThis.window = { matchMedia: () => ({ matches: false }), devicePixelRatio: 1 };
  globalThis.ResizeObserver = class { observe() {} };
  globalThis.requestAnimationFrame = callback => { nextFrame = callback; return 1; };
  globalThis.cancelAnimationFrame = () => {};
  try {
    const waveform = createWaveforms(() => {});
    waveform.replace([{ time: 0, pressure: 5, flow: 0, volume: 0 }, { time: 1, pressure: 10, flow: 5, volume: 50 }]);
    waveform.setPaused(false);
    const initial = paints;
    nextFrame(0);
    assert.equal(paints, initial + 3);
    nextFrame(10);
    assert.equal(paints, initial + 3);
    nextFrame(40);
    assert.equal(paints, initial + 6);
    simulator.hidden = true;
    nextFrame(80);
    assert.equal(paints, initial + 6);
    simulator.hidden = false;
    nextFrame(120);
    assert.equal(paints, initial + 9);
  } finally {
    Object.assign(globalThis, previous);
  }
});
