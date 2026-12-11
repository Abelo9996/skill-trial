"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { execFileSync } = require("node:child_process");
const { analyze, contrast, signP } = require("../lib/analysis");
const { report } = require("../lib/report");
const { fromRerun } = require("../lib/rerun");
const { complete, fileName } = require("../adapters/ollama");
const sample = require("../docs/example.json");
const cli = path.resolve(__dirname, "../bin/skill-trial.js");
function temp(t) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "skill-trial-test-"));
  t.after(() => fs.rmSync(d, { recursive: true, force: true }));
  return d;
}
test("public demo can be reproduced from fresh fixtures", (t) => {
  const d = temp(t),
    out = path.join(d, "result");
  execFileSync(process.execPath, [cli, "demo", out]);
  const raw = JSON.parse(fs.readFileSync(path.join(out, "trial.json")));
  const sorted = (d) =>
    d.runs.map((r) => [r.task, r.arm, r.repeat, r.status].join("/")).sort();
  assert.deepEqual(sorted(raw), sorted(sample));
  const c = contrast(analyze(raw), "none");
  assert.deepEqual([c.better, c.worse, c.tied, c.p], [3, 1, 2, 0.625]);
  assert.throws(() =>
    execFileSync(process.execPath, [cli, "demo", out], { stdio: "pipe" }),
  );
  assert.equal(
    report(sample),
    fs.readFileSync(path.resolve(__dirname, "../docs/index.html"), "utf8"),
  );
});
test("demo preserves an existing report even when trial.json is absent", (t) => {
  const out = temp(t);
  const reportFile = path.join(out, "report.html");
  fs.writeFileSync(reportFile, "previous report");
  assert.throws(
    () => execFileSync(process.execPath, [cli, "demo", out], { stdio: "pipe" }),
    /Choose a fresh output directory/,
  );
  assert.equal(fs.readFileSync(reportFile, "utf8"), "previous report");
  assert.equal(fs.existsSync(path.join(out, "trial.json")), false);
});

test("demo preserves an existing trial even when trial.json is absent", (t) => {
  const out = temp(t);
  const existingFile = path.join(out, "trial.json");
  fs.writeFileSync(existingFile, "previous report");
  assert.throws(
    () => execFileSync(process.execPath, [cli, "demo", out], { stdio: "pipe" }),
    /Choose a fresh output directory/,
  );
  assert.equal(fs.readFileSync(existingFile, "utf8"), "previous report");
  assert.equal(fs.existsSync(path.join(out, "report.html")), false);
});

test("pairs errors and omissions across all arms and validates duplicates", () => {
  const d = structuredClone(sample);
  d.runs[0].status = "error";
  d.runs.pop();
  const s = analyze(d);
  assert.ok(s.complete < s.planned);
  d.runs = [];
  assert.equal(contrast(analyze(d), "neutral").delta, null);
  d.runs = [sample.runs[1], sample.runs[1]];
  assert.throws(() => analyze(d), /Duplicate/);
});
test("each task counts equally even with unequal complete repeats", () => {
  const d = {
    ...sample,
    repeats: 2,
    tasks: sample.tasks.slice(0, 2),
    runs: [],
  };
  for (let i = 0; i < 2; i++)
    for (let k = 1; k <= (i ? 2 : 1); k++)
      for (const arm of ["skill", "none", "neutral"])
        d.runs.push({
          task: d.tasks[i].id,
          repeat: k,
          arm,
          status: i === 0 && arm === "skill" ? "pass" : "fail",
        });
  assert.equal(analyze(d).rates.skill, 0.5);
  assert.ok(Math.abs(signP(6, 0) - 0.03125) < 1e-12);
  assert.equal(signP(1000, 1000), 1);
});
test("untrusted result text stays inside the JSON data tag", () => {
  const title = "</script><img src=x onerror=alert(1)>";
  assert.ok(!report({ ...sample, title }).includes(title));
});
test("rerun-bench import omits logs, rejects aliases and mismatched settings", (t) => {
  const d = temp(t);
  const dirs = ["a", "b", "c"].map((n) => path.join(d, n));
  for (const dir of dirs) {
    fs.mkdirSync(dir);
    fs.writeFileSync(
      path.join(dir, "meta.json"),
      JSON.stringify({
        agent: "my-agent",
        model: "fixed",
        tasks: ["one"],
        runs_per_task: 1,
      }),
    );
    fs.writeFileSync(
      path.join(dir, "runs.jsonl"),
      JSON.stringify({
        task_id: "one",
        run_index: 0,
        passed: true,
        agent_stdout_tail: "PRIVATE-LOG",
      }),
    );
  }
  const imported = fromRerun("Own historical fix", dirs);
  assert.equal(analyze(imported).complete, 1);
  assert.ok(!JSON.stringify(imported).includes("PRIVATE-LOG"));
  assert.throws(
    () => fromRerun("Duplicated", [dirs[0], dirs[0], dirs[2]]),
    /distinct/,
  );
  fs.writeFileSync(
    path.join(dirs[1], "meta.json"),
    JSON.stringify({ agent: "other", tasks: ["one"], runs_per_task: 1 }),
  );
  assert.throws(() => fromRerun("Mixed", dirs), /must share/);
});
test("starter local-model adapter passes the budget, model and seed to the loopback service", async (t) => {
  const d = temp(t),
    old = process.cwd();
  process.chdir(d);
  try {
    fs.writeFileSync("input.txt", "hello");
    let call;
    await complete(
      {
        prompt: "uppercase",
        inputs: ["input.txt"],
        output: "answer.txt",
        instructions: "Preserve text",
        repeat: 2,
        model: "fixture-model",
        maxOutputTokens: 16,
      },
      async (url, opt) => {
        call = { url, ...JSON.parse(opt.body) };
        return {
          ok: true,
          json: async () => ({ message: { content: "HELLO" } }),
        };
      },
    );
    assert.match(call.url, /127\.0\.0\.1/);
    assert.deepEqual(call.options, { seed: 2, num_predict: 16 });
    assert.equal(fs.readFileSync("answer.txt", "utf8"), "HELLO");
    assert.throws(() => fileName("../escape"));
  } finally {
    process.chdir(old);
  }
});
test("init creates a portable editable experiment without running a model", (t) => {
  const d = temp(t),
    starter = path.join(d, "own");
  execFileSync(process.execPath, [cli, "init", starter, "my-model"]);
  const plan = JSON.parse(fs.readFileSync(path.join(starter, "plan.json")));
  assert.equal(plan.adapter, "ollama.js");
  assert.equal(plan.source, "experiment");
  assert.equal(plan.model, "my-model");
  assert.ok(fs.statSync(path.join(starter, plan.verifier)).isFile());
});


test("resumed imports preserve per-task targets and reject mismatched arms", (t) => {
  const root = temp(t);
  const dirs = ["skill", "none", "neutral"].map(arm => path.join(root, arm));
  const meta = {agent: "mock", tasks: ["A", "B"], runs_per_task: 2, planned_task_runs: {A: 2, B: 1}};
  for (const dir of dirs) {
    fs.mkdirSync(dir);
    fs.writeFileSync(path.join(dir, "meta.json"), JSON.stringify(meta));
    const rows = [["A", 0], ["A", 1], ["B", 0]].map(([task_id, run_index]) =>
      JSON.stringify({task_id, run_index, passed: true}));
    fs.writeFileSync(path.join(dir, "runs.jsonl"), rows.join("\n"));
  }
  const imported = fromRerun("Resumed plans", dirs);
  const result = analyze(imported);
  assert.equal(result.complete, 3);
  assert.equal(result.planned, 3);
  imported.runs.push({task: "B", repeat: 2, arm: "skill", status: "pass"});
  assert.throws(() => analyze(imported), /outside/);
  meta.planned_task_runs = {A: 1, B: 2};
  fs.writeFileSync(path.join(dirs[1], "meta.json"), JSON.stringify(meta));
  assert.throws(() => fromRerun("Mismatched plans", dirs), /must share/);
});


test("report identifies an unreadable trial before writing output", (t) => {
  const d = temp(t);
  const trial = path.join(d, "interrupted.json");
  const dest = path.join(d, "report.html");
  fs.writeFileSync(trial, '{"runs": [');
  assert.throws(
    () => execFileSync(process.execPath, [cli, "report", trial, dest], { stdio: "pipe" }),
    /Invalid JSON in .*interrupted\.json/,
  );
  assert.equal(fs.existsSync(dest), false);
});
