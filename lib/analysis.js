"use strict";

const arms = ["skill", "none", "neutral"];
const labels = {
  skill: "Real skill",
  none: "No skill",
  neutral: "Neutral text",
};
const states = ["pass", "fail", "error"];
function ensure(condition, message) {
  if (!condition) throw new Error(message);
}
function isText(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function analyze(data) {
  ensure(
    data && data.version === 1 && isText(data.title),
    "Expected a version 1 trial with a title.",
  );
  ensure(
    ["scripted", "experiment", "imported"].includes(data.kind),
    "Unknown trial source.",
  );
  ensure(
    Number.isSafeInteger(data.repeats) &&
      data.repeats >= 1 &&
      data.repeats <= 1000,
    "Expected 1–1000 repeats.",
  );
  ensure(
    Array.isArray(data.tasks) &&
      data.tasks.length &&
      data.tasks.length * data.repeats <= 100000,
    "Invalid task list or trial too large.",
  );
  ensure(Array.isArray(data.runs), "Trial must contain a runs array.");
  const tasks = new Map();
  let planned = 0;
  for (const t of data.tasks) {
    ensure(
      t && isText(t.id) && isText(t.title) && !tasks.has(t.id),
      "Each task needs a unique ID and a title.",
    );
    const repeats = t.repeats === undefined ? data.repeats : t.repeats;
    ensure(Number.isSafeInteger(repeats) && repeats >= 1 && repeats <= data.repeats,
      "Invalid task repeat target.");
    planned += repeats;
    tasks.set(t.id, {
      repeats,
      id: t.id,
      title: t.title,
      blocks: new Map(),
      complete: 0,
      counts: { skill: 0, none: 0, neutral: 0 },
    });
  }
  for (const run of data.runs) {
    ensure(
      run &&
        tasks.has(run.task) &&
        arms.includes(run.arm) &&
        states.includes(run.status),
      "Invalid task, condition or outcome.",
    );
    ensure(
      Number.isSafeInteger(run.repeat) &&
        run.repeat >= 1 &&
        run.repeat <= tasks.get(run.task).repeats,
      "Repeat is outside the trial plan.",
    );
    const { blocks } = tasks.get(run.task);
    if (!blocks.has(run.repeat)) blocks.set(run.repeat, {});
    const block = blocks.get(run.repeat);
    ensure(
      !Object.hasOwn(block, run.arm),
      "Duplicate result for the same task, repeat and condition.",
    );
    block[run.arm] = run.status;
    if (run.errorStage !== undefined) {
      ensure(
        run.status === "error" && ["adapter", "verifier"].includes(run.errorStage),
        "An error stage must identify the adapter or verifier on an errored observation.",
      );
      block.errorStages ??= {};
      block.errorStages[run.arm] = run.errorStage;
    }
  }
  const included = [];
  let complete = 0;
  for (const t of tasks.values()) {
    for (const block of t.blocks.values()) {
      if (!arms.every((a) => block[a] === "pass" || block[a] === "fail"))
        continue;
      for (const a of arms) t.counts[a] += Number(block[a] === "pass");
      t.complete++;
    }
    complete += t.complete;
    if (t.complete) included.push(t);
  }
  const rates = {};
  for (const arm of arms)
    rates[arm] = included.length
      ? included.reduce((sum, t) => sum + t.counts[arm] / t.complete, 0) /
        included.length
      : null;
  return {
    tasks: [...tasks.values()],
    rates,
    complete,
    planned,
    included: included.length,
  };
}

// Two-sided exact sign test on task directions, after dropping ties. Compute
// from the mode outwards to keep the weights finite on large suites.
function signP(wins, losses) {
  const n = wins + losses;
  if (!n) return 1;
  const tail = Math.min(wins, losses);
  const mode = Math.floor(n / 2);
  let weight = 1,
    total = 1,
    left = Number(mode <= tail);
  for (let k = mode; k > 0; k--) {
    weight *= k / (n - k + 1);
    total += weight;
    if (k - 1 <= tail) left += weight;
  }
  weight = 1;
  for (let k = mode; k < n; k++) {
    weight *= (n - k) / (k + 1);
    total += weight;
  }
  return Math.min(1, (2 * left) / total);
}

function contrast(summary, baseline) {
  ensure(
    ["none", "neutral"].includes(baseline),
    "Choose a comparison condition.",
  );
  const changes = { better: 0, worse: 0, tied: 0 };
  for (const t of summary.tasks) {
    if (!t.complete) continue;
    const delta = t.counts.skill - t.counts[baseline];
    changes[delta > 0 ? "better" : delta < 0 ? "worse" : "tied"]++;
  }
  const delta = summary.included
    ? (summary.rates.skill - summary.rates[baseline]) * 100
    : null;
  return { ...changes, delta, p: signP(changes.better, changes.worse) };
}
if (typeof module !== "undefined" && module.exports)
  module.exports = { arms, labels, analyze, contrast, signP, ensure, isText };
