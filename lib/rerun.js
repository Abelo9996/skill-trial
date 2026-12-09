"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { arms, analyze, ensure } = require("./analysis");
const { read } = require("./trial");

function fromRerun(title, directories) {
  ensure(
    new Set(directories.map((d) => fs.realpathSync(d))).size === 3,
    "Choose three distinct result directories.",
  );
  let setup, trial;
  const models = new Set();
  for (const [index, arm] of arms.entries()) {
    const folder = directories[index];
    const meta = read(path.join(folder, "meta.json"));
    ensure(
      Array.isArray(meta.tasks) &&
        meta.tasks.length &&
        typeof meta.agent === "string",
      "Missing rerun-bench task or agent metadata.",
    );
    const tasks = [...meta.tasks].sort();
    const plan = meta.planned_task_runs;
    if (plan !== undefined) {
      ensure(
        plan && typeof plan === "object" && !Array.isArray(plan) &&
          Object.keys(plan).length === tasks.length &&
          tasks.every(id => Object.hasOwn(plan, id) && Number.isSafeInteger(plan[id]) && plan[id] >= 1 && plan[id] <= meta.runs_per_task),
        "Invalid per-task repeat targets.",
      );
    }
    const targets = tasks.map(id => plan === undefined ? meta.runs_per_task : plan[id]);
    const canonical = (value) =>
      Array.isArray(value)
        ? value.map(canonical)
        : value && typeof value === "object"
          ? Object.fromEntries(
              Object.keys(value)
                .sort()
                .map((k) => [k, canonical(value[k])]),
            )
          : value;
    const settings = JSON.stringify(
      canonical([
        tasks,
        meta.runs_per_task,
        targets,
        meta.agent,
        meta.model,
        meta.agent_options,
        meta.seed,
        meta.cli_version,
        meta.rerun_bench_version,
      ]),
    );
    if (!trial) {
      setup = settings;
      trial = {
        version: 1,
        title,
        kind: "imported",
        model: meta.model || meta.agent,
        repeats: meta.runs_per_task,
        tasks: tasks.map((id, i) => targets[i] === meta.runs_per_task
          ? { id, title: id }
          : { id, title: id, repeats: targets[i] }),
        runs: [],
      };
    }
    ensure(
      setup === settings,
      "The run folders must share tasks, repeat count, agent, model, seed, versions and agent options.",
    );
    const rows = fs
      .readFileSync(path.join(folder, "runs.jsonl"), "utf8")
      .split(/\r?\n/)
      .filter((x) => x.trim())
      .map((x) => JSON.parse(x));
    for (const r of rows) {
      if (r.model) models.add(r.model);
      const error = Boolean(
        r.agent_error ||
          r.is_error ||
          r.agent_timed_out ||
          r.verify_timed_out ||
          (r.agent_exit_code != null && r.agent_exit_code !== 0),
      );
      ensure(
        error || typeof r.passed === "boolean",
        "Missing Boolean verifier outcome.",
      );
      ensure(Number.isSafeInteger(r.run_index), "Missing integer run index.");
      trial.runs.push({
        task: r.task_id,
        repeat: r.run_index + 1,
        arm,
        status: error ? "error" : r.passed ? "pass" : "fail",
      });
    }
  }
  ensure(models.size <= 1, "Observed model names differ across runs.");
  if (models.size) trial.model = [...models][0];
  analyze(trial);
  return trial;
}
module.exports = { fromRerun };
