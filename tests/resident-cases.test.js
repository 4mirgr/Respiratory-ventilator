import assert from "node:assert/strict";
import test from "node:test";

import { scenarios } from "../content.js";
import { simulate } from "../model.js";
import { residentCases, evaluateResidentCase } from "../resident-cases.js";

function attempt(id, changes = {}, language = "en") {
  const exercise = residentCases.find(item => item.id === id);
  const patient = scenarios.find(item => item.id === exercise.scenario);
  const settings = { airway: "clear", airwaySeverity: 50, hold: "none", ...patient.defaults, ...exercise.initialSettings, ...changes };
  const { metrics, gas, hold } = simulate(patient, settings);
  const results = evaluateResidentCase(id, { settings, metrics, gas, hold, holds: {} }, language);
  assert.ok(results.length > 0, id);
  return results;
}

function expectPass(id, settings) {
  const rows = attempt(id, settings);
  const failures = rows.filter(row => !row.passed);
  assert.deepEqual(failures.map(row => [row.label, row.observed, row.feedback]), [], id);
}

function expectCorrection(id, settings) {
  const rows = attempt(id, settings);
  assert.ok(rows.some(row => !row.passed && row.feedback?.trim()), id + " should identify an error");
}

test("every resident case has a correctable starting point and equivalent feedback decisions in Persian and English", () => {
  for (const exercise of residentCases) {
    for (const field of ["title", "vignette", "task"]) {
      assert.match(exercise[field].fa, /[\u0600-\u06ff]/u);
      assert.match(exercise[field].en, /[a-z]/i);
    }
    assert.ok(exercise.sources.length > 0, exercise.id);
    for (const source of exercise.sources) assert.equal(new URL(source.url).protocol, "https:");
    const before = structuredClone(exercise.initialSettings);
    const fa = attempt(exercise.id, {}, "fa");
    const en = attempt(exercise.id, {}, "en");
    assert.ok(en.some(row => !row.passed), exercise.id);
    assert.deepEqual(fa.map(row => row.passed), en.map(row => row.passed));
    for (const [index, row] of fa.entries()) {
      assert.match(row.feedback, /[\u0600-\u06ff]/u);
      assert.match(en[index].feedback, /[a-z]/i);
      assert.equal(typeof row.passed, "boolean");
    }
    assert.deepEqual(exercise.initialSettings, before);
  }
});

test("lung protection accepts a range of volumes but also requires a measured plateau", () => {
  expectPass("ards-volume", { vt: 360, hold: "inspiratory" });
  expectPass("ards-volume", { vt: 400, hold: "inspiratory" });
  expectPass("ards-volume", { vt: 240, rr: 30, hold: "inspiratory" });
  expectCorrection("ards-volume", { vt: 360, hold: "none" });
  expectCorrection("ards-volume", { vt: 600, hold: "inspiratory" });
  expectCorrection("ards-volume", { vt: 240, rr: 20, hold: "inspiratory" });
});

test("obstructive ventilation checks rate, time available to expire and expiratory occlusion", () => {
  expectPass("copd-expiration", { rr: 12, ie: 4, hold: "expiratory" });
  expectPass("copd-expiration", { rr: 14, ie: 3, hold: "expiratory" });
  expectCorrection("copd-expiration", { rr: 28, ie: 4, hold: "expiratory" });
  expectCorrection("copd-expiration", { rr: 12, ie: 1, hold: "expiratory" });
  expectCorrection("copd-expiration", { rr: 12, ie: 4, hold: "inspiratory" });
});

test("septic metabolic acidosis accepts alternate volume–rate combinations with effective compensation", () => {
  expectPass("sepsis-ventilation", { vt: 455, rr: 24 });
  expectPass("sepsis-ventilation", { vt: 430, rr: 26 });
  expectCorrection("sepsis-ventilation", { vt: 455, rr: 12 });
  expectCorrection("sepsis-ventilation", { vt: 680, rr: 17 });
});

test("ARDS oxygen titration checks oxygen need, gas exchange and the pressure measured after changing PEEP", () => {
  expectPass("ards-oxygen", { peep: 10, fio2: 40, hold: "inspiratory" });
  expectCorrection("ards-oxygen", { peep: 10, fio2: 90, hold: "inspiratory" });
  expectCorrection("ards-oxygen", { peep: 10, fio2: 40, hold: "none" });
  // Oxygen tension is now on target, but measured plateau is 33 cmH₂O.
  const highPressure = attempt("ards-oxygen", { peep: 20, fio2: 30, hold: "inspiratory" });
  assert.deepEqual(highPressure.filter(row => !row.passed).map(row => row.label), ["End-inspiratory plateau pressure"]);
});

test("a pressure alarm from secretions requires restoration of airway patency", () => {
  expectPass("airway-secretions", { airway: "clear", hold: "inspiratory" });
  expectCorrection("airway-secretions", { hold: "inspiratory" });
  expectCorrection("airway-secretions", { airway: "blocked", hold: "inspiratory" });
});

test("absent gas and pressure measurements cannot satisfy a numeric target", () => {
  expectCorrection("ards-volume", { airway: "blocked", vt: 360, hold: "inspiratory" });
  expectCorrection("ards-oxygen", { airway: "blocked", peep: 10, fio2: 40, hold: "inspiratory" });
  expectCorrection("copd-expiration", { airway: "blocked", rr: 12, ie: 4, hold: "expiratory" });
  expectCorrection("sepsis-ventilation", { airway: "blocked", vt: 455, rr: 24 });
});
test("bilevel support separates ventilation from oxygen titration when bicarbonate is chronically high", () => {
  expectCorrection("ohs-bilevel", { inspPressure: 5, fio2: 21 });
  expectCorrection("ohs-bilevel", { inspPressure: 8, fio2: 35 });
  expectCorrection("ohs-bilevel", { inspPressure: 12, fio2: 21 });
  expectPass("ohs-bilevel", { inspPressure: 7, fio2: 21 });
  expectPass("ohs-bilevel", { inspPressure: 8, fio2: 21 });
});
