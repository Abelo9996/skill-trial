"use strict";
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const child = require("node:child_process");
const { randomInt, createHash } = require("node:crypto");
const { arms, analyze, ensure, isText } = require("./analysis");

function read(file) {
  const content = fs.readFileSync(file, "utf8");
  try {
    return JSON.parse(content);
  } catch (error) {
    throw new Error(`Invalid JSON in ${file}: ${error.message}`, { cause: error });
  }
}
function save(file, data) {
  const temporary = file + ".tmp";
  fs.writeFileSync(temporary, JSON.stringify(data, null, 2) + "\n");
  fs.renameSync(temporary, file);
}
function wordCount(text) {
  return text.trim().split(/\s+/u).filter(Boolean).length;
}
function neutralText(count) {
  const words =
    "The small gallery opens on a quiet morning and closes when the clock above the entrance strikes the evening hour".split(
      " ",
    );
  return (
    Array.from({ length: count }, (_, i) => words[i % words.length]).join(" ") +
    "."
  );
}
function shuffle(items) {
  const order = [...items];
  for (let i = order.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}
function loadPlan(file) {
  const c = read(file);
  const base = path.dirname(path.resolve(file));
  ensure(
    c &&
      isText(c.title) &&
      isText(c.model) &&
      Array.isArray(c.tasks) &&
      c.tasks.length,
    "Plan needs title, model and tasks.",
  );
  ensure(
    Number.isInteger(c.timeoutSeconds) &&
      c.timeoutSeconds >= 1 &&
      c.timeoutSeconds <= 3600,
    "Set timeoutSeconds to 1–3600.",
  );
  ensure(
    isText(c.skill) && isText(c.adapter) && isText(c.verifier),
    "Set skill, adapter and verifier paths.",
  );
  const maxOutputTokens = c.maxOutputTokens ?? 1024;
  ensure(
    Number.isInteger(maxOutputTokens) &&
      maxOutputTokens >= 1 &&
      maxOutputTokens <= 65536,
    "Set maxOutputTokens to 1–65536.",
  );
  const located = (x) => path.resolve(base, x);
  const skill = fs.readFileSync(located(c.skill), "utf8").trim();
  ensure(wordCount(skill) > 0, "The skill must contain instructions.");
  const neutral = c.neutral
    ? fs.readFileSync(located(c.neutral), "utf8").trim()
    : neutralText(wordCount(skill));
  ensure(
    wordCount(neutral) === wordCount(skill),
    "The neutral text and skill must have equal word counts.",
  );
  const tasks = c.tasks.map((t) => {
    ensure(
      isText(t.id) && isText(t.title) && isText(t.prompt) && isText(t.fixture),
      "Each task needs id, title, prompt and fixture.",
    );
    const fixture = located(t.fixture);
    ensure(fs.statSync(fixture).isDirectory(), "Fixture must be a directory.");
    return { ...t, fixture };
  });
  const adapter = located(c.adapter),
    verifier = located(c.verifier);
  for (const script of [adapter, verifier])
    ensure(fs.statSync(script).isFile(), "Expected a Node script.");
  return { ...c, maxOutputTokens, tasks, skill, neutral, adapter, verifier };
}
function copyFixture(source, dest) {
  for (const ent of fs.readdirSync(source, { withFileTypes: true })) {
    ensure(
      ![".git", ".hg", ".svn"].includes(ent.name),
      "Export clean fixtures without repository history.",
    );
    const from = path.join(source, ent.name),
      to = path.join(dest, ent.name);
    if (ent.isDirectory()) {
      fs.mkdirSync(to);
      copyFixture(from, to);
    } else if (ent.isFile()) fs.copyFileSync(from, to);
    else
      throw new Error(
        "Fixtures may contain only ordinary files and directories.",
      );
  }
}
function invoke(script, work, input, timeout) {
  return child.spawnSync(process.execPath, [script], {
    cwd: work,
    input: JSON.stringify(input),
    encoding: "utf8",
    timeout: timeout * 1000,
    killSignal: "SIGKILL",
    maxBuffer: 1024 * 1024,
    stdio: ["pipe", "pipe", "pipe"],
  });
}
function runTrial(file, dest, kind) {
  const plan = loadPlan(file);
  fs.mkdirSync(dest, { recursive: true });
  const out = path.join(dest, "trial.json");
  const data = {
    version: 1,
    title: plan.title,
    kind: kind || (plan.source === "scripted" ? "scripted" : "experiment"),
    model: plan.model,
    repeats: plan.repeats,
    timeoutSeconds: plan.timeoutSeconds,
    maxOutputTokens: plan.maxOutputTokens,
    skillWords: wordCount(plan.skill),
    skillHash: createHash("sha256").update(plan.skill).digest("hex"),
    tasks: plan.tasks.map(({ id, title }) => ({ id, title })),
    runs: [],
  };
  analyze(data);
  // Exclusive creation keeps an accidental rerun from replacing trial evidence.
  fs.writeFileSync(out, JSON.stringify(data, null, 2) + "\n", { flag: "wx" });
  const instructions = { skill: plan.skill, none: "", neutral: plan.neutral };
  for (let repeat = 1; repeat <= plan.repeats; repeat++) {
    for (const task of shuffle(plan.tasks)) {
      for (const arm of shuffle(arms)) {
        const work = fs.mkdtempSync(path.join(os.tmpdir(), "skill-trial-"));
        let status = "error";
        let errorStage = "adapter";
        try {
          copyFixture(task.fixture, work);
          const attempted = invoke(
            plan.adapter,
            work,
            {
              prompt: task.prompt,
              instructions: instructions[arm],
              model: plan.model,
              repeat,
              maxOutputTokens: plan.maxOutputTokens,
              inputs: task.inputs || ["input.txt"],
              output: task.output || "output.json",
            },
            plan.timeoutSeconds,
          );
          if (attempted.status === 0 && !attempted.error) {
            // Grader receives the task identity and workspace. The condition,
            // skill text, agent output and expected result stay off its input.
            errorStage = "verifier";
            const graded = invoke(
              plan.verifier,
              work,
              { task: task.id },
              plan.timeoutSeconds,
            );
            if (!graded.error && graded.status === 0) status = "pass";
            if (!graded.error && graded.status === 1) status = "fail";
          }
        } finally {
          fs.rmSync(work, { recursive: true, force: true });
        }
        const observation = { task: task.id, repeat, arm, status };
        if (status === "error") observation.errorStage = errorStage;
        data.runs.push(observation);
        save(out, data);
      }
    }
  }
  return data;
}
module.exports = { runTrial, read, save, neutralText, wordCount };
