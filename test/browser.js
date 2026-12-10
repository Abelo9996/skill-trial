"use strict";
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { pathToFileURL } = require("node:url");
const { spawn } = require("node:child_process");
const assert = require("node:assert/strict");
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const root = path.resolve(__dirname, "..");
async function main() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "skill-trial-chrome-"));
  const bin =
    process.env.CHROME_BIN ||
    (process.platform === "darwin"
      ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
      : "google-chrome");
  const child = spawn(
    bin,
    [
      "--headless",
      "--disable-gpu",
      "--disable-extensions",
      "--disable-background-networking",
      "--no-first-run",
      "--remote-debugging-port=0",
      "--user-data-dir=" + profile,
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  const stopped = new Promise((resolve) => child.once("exit", resolve));
  let socket;
  try {
    const portFile = path.join(profile, "DevToolsActivePort");
    for (
      let i = 0;
      i < 400 && !fs.existsSync(portFile) && child.exitCode === null;
      i++
    )
      await sleep(100);
    const port = fs.readFileSync(portFile, "utf8").split("\n")[0];
    const tabs = await (
      await fetch("http://127.0.0.1:" + port + "/json/list")
    ).json();
    socket = new WebSocket(
      tabs.find((t) => t.type === "page").webSocketDebuggerUrl,
    );
    await new Promise((r, j) => {
      socket.onopen = r;
      socket.onerror = j;
    });
    let sequence = 0;
    const pending = new Map(),
      exceptions = [];
    socket.onmessage = ({ data }) => {
      const v = JSON.parse(data);
      if (v.method === "Runtime.exceptionThrown")
        exceptions.push(v.params.exceptionDetails.text);
      if (pending.has(v.id)) {
        const [r, j] = pending.get(v.id);
        pending.delete(v.id);
        v.error ? j(new Error(v.error.message)) : r(v.result);
      }
    };
    function cmd(method, params = {}) {
      return new Promise((r, j) => {
        const id = ++sequence;
        pending.set(id, [r, j]);
        socket.send(JSON.stringify({ id, method, params }));
      });
    }
    async function evaluate(expression) {
      const r = await cmd("Runtime.evaluate", {
        expression,
        returnByValue: true,
        awaitPromise: true,
      });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.text);
      return r.result.value;
    }
    async function until(expression) {
      for (let i = 0; i < 150; i++) {
        if (await evaluate(expression)) return;
        await sleep(100);
      }
      throw new Error("Timed out waiting for " + expression);
    }
    async function upload(file) {
      const { root } = await cmd("DOM.getDocument");
      const { nodeId } = await cmd("DOM.querySelector", {
        nodeId: root.nodeId,
        selector: "#file",
      });
      await cmd("DOM.setFileInputFiles", { nodeId, files: [file] });
    }
    await cmd("Runtime.enable");
    await cmd("Page.enable");
    await cmd("Emulation.setDeviceMetricsOverride", {
      width: 1200,
      height: 880,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await cmd("Page.navigate", {
      url: pathToFileURL(path.join(root, "docs/index.html")).href,
    });
    await until(
      "document.querySelector('#delta')?.textContent.includes('+33.3')",
    );
    assert.equal(
      await evaluate("document.querySelectorAll('.task').length"),
      6,
    );
    if (process.env.PREVIEW_PNG) {
      const png = await cmd("Page.captureScreenshot", { format: "png" });
      fs.writeFileSync(
        process.env.PREVIEW_PNG,
        Buffer.from(png.data, "base64"),
      );
    }
    await evaluate(
      "document.querySelector('[data-base=neutral]').click();document.querySelector('#filter').value='worse';document.querySelector('#filter').dispatchEvent(new Event('change'));document.querySelector('.task summary').click()",
    );
    assert.equal(
      await evaluate(
        "document.querySelector('[data-base=neutral]').getAttribute('aria-pressed')",
      ),
      "true",
    );
    assert.equal(
      await evaluate("document.querySelectorAll('details.task[open]').length"),
      1,
    );
    assert.match(
      await evaluate("document.querySelector('.task').innerText"),
      /Tab-separated contact list/,
    );
    assert.deepEqual(
      await evaluate(
        "Array.from(document.querySelectorAll('.task tbody td'),x=>x.textContent)",
      ),
      ["Fail", "Pass", "Pass"],
    );
    for (const [width, height] of [
      [320, 710],
      [390, 844],
      [768, 1024],
      [1024, 768],
    ]) {
      await cmd("Emulation.setDeviceMetricsOverride", {
        width,
        height,
        deviceScaleFactor: 1,
        mobile: true,
      });
      assert.equal(
        await evaluate(
          "document.documentElement.scrollWidth<=window.innerWidth",
        ),
        true,
        "Horizontal overflow at " + width,
      );
    }
    const bad = path.join(profile, "invalid.json");
    fs.writeFileSync(bad, "{}");
    await upload(bad);
    await until("!document.querySelector('#error').hidden");
    const good = path.join(root, "docs/example.json");
    const partial = JSON.parse(fs.readFileSync(good, "utf8"));
    const task = partial.tasks[0];
    partial.tasks = [task];
    partial.runs = ["skill", "none", "neutral"].map((arm, i) => ({
      task: task.id, repeat: 1, arm, status: "error",
      ...(i === 0 ? {} : { errorStage: i === 1 ? "adapter" : "verifier" }),
    }));
    const partialFile = path.join(profile, "partial.json");
    fs.writeFileSync(partialFile, JSON.stringify(partial));
    await upload(partialFile);
    await until("document.querySelector('#coverage').textContent === '0 / 1 matched repeats'");
    await evaluate("document.querySelector('.task summary').click()");
    await until("document.querySelector('.task tbody td')");
    assert.deepEqual(
      await evaluate("Array.from(document.querySelectorAll('.task tbody td'), x => x.textContent)"),
      ["Error", "Error (adapter)", "Error (verifier)"],
    );
    const resumed = JSON.parse(fs.readFileSync(good, "utf8"));
    resumed.repeats = 2;
    resumed.tasks = [{id: "short", title: "Short", repeats: 1}, {id: "long", title: "Long"}];
    resumed.runs = resumed.tasks.flatMap(task =>
      Array.from({length: task.repeats || 2}, (_, i) =>
        ["skill", "none", "neutral"].map(arm => ({task: task.id, repeat: i + 1, arm, status: "pass"}))).flat());
    const resumedFile = path.join(profile, "resumed.json");
    fs.writeFileSync(resumedFile, JSON.stringify(resumed));
    await upload(resumedFile);
    await until("document.querySelector('#coverage').textContent === '3 / 3 matched repeats'");
    await evaluate("document.querySelector('.task summary').click()");
    await until("document.querySelector('.task tbody tr')");
    assert.equal(await evaluate("document.querySelectorAll('.task tbody tr').length"), 1);
    // One scored repeat can coexist with missing evidence on the same task.
    resumed.runs.pop();
    fs.writeFileSync(resumedFile, JSON.stringify(resumed));
    await upload(resumedFile);
    await until("document.querySelector('#coverage').textContent === '2 / 3 matched repeats'");
    await cmd("Emulation.setDeviceMetricsOverride", {
      width: 320, height: 710, deviceScaleFactor: 1, mobile: true,
    });
    await evaluate("document.querySelector('#filter').focus()");
    for (const type of ["keyDown", "keyUp"])
      await cmd("Input.dispatchKeyEvent", {type, key: "End", windowsVirtualKeyCode: 35});
    await until("document.querySelector('#filter').value === 'incomplete'");
    assert.deepEqual(await evaluate("Array.from(document.querySelectorAll('.taskname'), el => el.textContent)"),
      ["Long1 / 2 matched"]);
    assert.ok(await evaluate("document.documentElement.scrollWidth <= window.innerWidth"));
    await evaluate("document.querySelector('.task summary').click()");
    await until("document.querySelector('.task tbody tr:last-child td:last-child')?.textContent === 'Missing'");
    await upload(good);
    await until(
      "document.querySelector('#error').hidden && document.querySelectorAll('.task').length===6",
    );
    await evaluate("document.querySelector('[data-base=none]').focus()");
    await cmd("Input.dispatchKeyEvent", {
      type: "keyDown",
      key: "Tab",
      windowsVirtualKeyCode: 9,
    });
    await cmd("Input.dispatchKeyEvent", {
      type: "keyUp",
      key: "Tab",
      windowsVirtualKeyCode: 9,
    });
    assert.equal(
      await evaluate("document.activeElement.dataset.base"),
      "neutral",
    );
    await cmd("Emulation.setDeviceMetricsOverride", {
      width: 320, height: 710, deviceScaleFactor: 1, mobile: true,
    });
    await cmd("Page.navigate", { url: pathToFileURL(path.join(root, "docs/studies/index.html")).href });
    await until("document.querySelectorAll('article h2 a').length === 10");
    assert.ok(await evaluate("document.documentElement.scrollWidth <= window.innerWidth"));
    const comparisons = await evaluate(`Array.from(document.querySelectorAll("article > div > table"), table => ({
      conditions: Array.from(table.querySelectorAll("thead th"), cell => cell.textContent),
      grades: Array.from(table.querySelectorAll("tbody tr"), row => Array.from(row.querySelectorAll("td"), cell => cell.textContent)),
      rules: Array.from(table.querySelectorAll('th[scope="row"]'), cell => cell.textContent)
    }))`);
    assert.equal(comparisons.length, 10);
    const slugs = await evaluate('Array.from(document.querySelectorAll("article h2 a"), a => a.getAttribute("href").split("/")[0])');
    for (const [index, comparison] of comparisons.entries()) {
      if (slugs[index] === "paired-evidence") {
        assert.deepEqual(comparison.conditions, ["Seed", "Real skill", "No skill", "Neutral text"]);
        assert.deepEqual(comparison.rules, ["1", "2"]);
        // The seed cells are checked against the archived raw grades below.
        continue;
      }
      if (slugs[index] === "bibtex-year") {
        const rows = require("../docs/studies/bibtex-year/inspections.json");
        const counts = field => ["skill", "none", "neutral"].map(arm => {
          const attempts = rows.filter(row => row.arm === arm);
          return attempts.filter(row => row[field]).length + " / " + attempts.length;
        });
        assert.deepEqual(comparison.grades, [counts("pass_original"), counts("all_fields_correct")]);
        assert.deepEqual(comparison.rules, ["Two-case regression testOriginal grade", "Every year correctPost-hoc content check"]);
        continue;
      }
      if (slugs[index] === "retry-safe-file") {
        const grades = require("../docs/studies/retry-safe-file/inspections.json");
        const counts = select => ["skill", "none", "neutral"].map(arm => {
          const attempts = grades.filter(row => row.arm === arm);
          return attempts.filter(select).length + " / " + attempts.length;
        });
        assert.deepEqual(comparison.grades, [counts(row => row.passed), counts(row => row.fence_replay.pass)]);
        assert.deepEqual(comparison.rules, ["Raw JSON", "Fence removedPost-hoc replay"]);
        continue;
      }
      if (slugs[index] === "xlsx-rich-text") {
        const rows = require("../docs/studies/xlsx-rich-text/inspections.json");
        const expected = ["original", "alias"].map(mode =>
          ["skill","none","neutral"].map(arm => rows.filter(row => row.arm === arm && row[mode].passes).length + " / 2"));
        assert.deepEqual(comparison.rules, ["Original", "Field aliasPost-hoc replay"]);
        assert.deepEqual(comparison.grades, expected);
        continue;
      }
      if (slugs[index] === "pdf-columns") {
        const expected = ["pdf-columns", "pdf-page-fields"].map(slug => {
          const {runs} = JSON.parse(fs.readFileSync(path.join(root, "docs/studies", slug, "trial.json")));
          return ["skill", "none", "neutral"].map(arm => {
            const attempts = runs.filter(row => row.arm === arm);
            assert.equal(attempts.length, 2);
            return attempts.filter(row => row.status === "pass").length + " / " + attempts.length;
          });
        });
        assert.deepEqual(comparison.conditions, ["Tool interface", "Real skill", "No skill", "Neutral text"]);
        assert.deepEqual(comparison.rules, ["Option array", "Named fields"]);
        assert.deepEqual(comparison.grades, expected);
        continue;
      }
      if (slugs[index] === "ffmpeg-metadata") {
        assert.deepEqual(comparison.conditions, ["Probe interface", "Real skill", "No skill", "Neutral text"]);
        assert.deepEqual(comparison.rules, ["Strict", "Fence-aware"]);
        const expected = ["ffmpeg-metadata", "ffmpeg-fenced"].map(slug => {
          const {runs} = JSON.parse(fs.readFileSync(path.join(root, "docs/studies", slug, "trial.json")));
          return ["skill", "none", "neutral"].map(arm => {
            const attempts = runs.filter(run => run.arm === arm);
            return attempts.filter(run => run.status === "pass").length + " / " + attempts.length;
          });
        });
        assert.deepEqual(comparison.grades, expected);
        continue;
      }
      if (slugs[index] === "defuddle") {
        assert.deepEqual(comparison.conditions, ["Grading rule", "Real skill", "No skill", "Neutral text"]);
        assert.deepEqual(comparison.rules, ["Original grade", "Title replicationFresh model run"]);
        const counts = ["defuddle", "defuddle-title"].map(slug => {
          const trial = JSON.parse(fs.readFileSync(path.join(root, "docs/studies", slug, "trial.json")));
          return ["skill", "none", "neutral"].map(arm => {
            const attempts = trial.runs.filter(r => r.arm === arm);
            return attempts.filter(r => r.status === "pass").length + " / " + attempts.length;
          });
        });
        assert.deepEqual(comparison.grades, counts);
        continue;
      }
      const {totals} = JSON.parse(fs.readFileSync(path.join(root, "docs/studies", slugs[index], "fence-diagnostic.json")));
      assert.deepEqual(comparison.conditions, ["Grading rule", "Real skill", "No skill", "Neutral text"]);
      assert.deepEqual(comparison.rules, ["Original grade", "Fence removedPost-hoc replay"]);
      assert.deepEqual(comparison.grades, ["strictPasses", "passesAfterUnwrapping"].map(rule =>
        ["skill", "none", "neutral"].map(arm => totals[arm][rule] + " / " + totals[arm].attempts)));
    }
    await evaluate("document.querySelector('#brand-slide summary').focus()");
    await cmd("Input.dispatchKeyEvent", {type:"keyDown", key:"Enter", code:"Enter", windowsVirtualKeyCode:13, text:"\r"});
    await cmd("Input.dispatchKeyEvent", {type:"keyUp", key:"Enter", code:"Enter", windowsVirtualKeyCode:13});
    await until("document.querySelector('#brand-slide').open");
    assert.equal(await evaluate("document.querySelectorAll('#brand-slide tbody tr').length"), 3);
    assert.ok(await evaluate("document.documentElement.scrollWidth <= window.innerWidth"));
    const evidence = require("../docs/studies/ffmpeg-fenced/parser-replay.json");
    await evaluate("document.querySelector('#parser-replay summary').focus()");
    assert.equal(await evaluate("document.activeElement.matches('#parser-replay summary')"), true);
    await cmd("Input.dispatchKeyEvent", {
      type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r",
    });
    await cmd("Input.dispatchKeyEvent", {
      type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13,
    });
    await until("document.querySelector('#parser-replay').open");
    assert.ok(await evaluate("document.documentElement.scrollWidth <= window.innerWidth"));
    const replayCells = await evaluate(`Array.from(document.querySelectorAll("#parser-replay tbody tr"), row =>
      Array.from(row.querySelectorAll("td"), cell => cell.textContent))`);
    const replayCounts = ["strict", "fenced"].map(parser => ["skill", "none", "neutral"].map(arm => {
      const rows = evidence.rows.filter(row => row.arm === arm);
      return rows.filter(row => row[parser].pass).length + " / " + rows.length;
    }));
    assert.deepEqual(replayCells, replayCounts);
    await evaluate("document.querySelector('article h2 a').click()");
    await until("document.querySelector('#title')?.textContent.includes('Brand Guidelines')");
    assert.equal(await evaluate("document.querySelectorAll('.task').length"), 2);
    await cmd("Page.navigate", {url:pathToFileURL(path.join(root,"docs/studies/index.html")).href});
    await until("document.querySelector('#xlsx-rich-text h2 a')");
    await evaluate("document.querySelector('#xlsx-rich-text h2 a').focus()");
    await cmd("Input.dispatchKeyEvent", {type:"keyDown",key:"Enter",code:"Enter",windowsVirtualKeyCode:13,text:"\r"});
    await cmd("Input.dispatchKeyEvent", {type:"keyUp",key:"Enter",code:"Enter",windowsVirtualKeyCode:13});
    await until("document.querySelector('#title')?.textContent.includes('XLSX')");
    assert.ok(await evaluate("document.documentElement.scrollWidth <= window.innerWidth"));
    await cmd("Page.navigate", {url:pathToFileURL(path.join(root,"docs/studies/index.html")).href + "#xlsx-handoff"});
    await until("document.querySelector('#handoff-title a')");
    const handoffs = require("../docs/studies/xlsx-handoff/inspections.json");
    const expectedHandoffs = ["skill","none","neutral"].map(arm => {
      const rows = handoffs.filter(row => row.arm === arm);
      return rows.filter(row => row.passes).length + " / " + rows.length;
    });
    assert.deepEqual(await evaluate("Array.from(document.querySelectorAll('#xlsx-handoff tbody td'), x => x.textContent)"), expectedHandoffs);
    assert.ok(await evaluate("document.documentElement.scrollWidth <= innerWidth"));
    await evaluate("document.querySelector('#handoff-title a').focus()");
    await cmd("Input.dispatchKeyEvent", {type:"keyDown",key:"Enter",code:"Enter",windowsVirtualKeyCode:13,text:"\r"});
    await cmd("Input.dispatchKeyEvent", {type:"keyUp",key:"Enter",code:"Enter",windowsVirtualKeyCode:13});
    await until("document.querySelector('#title')?.textContent.includes('handoff')");
    await cmd("Page.navigate", {url:pathToFileURL(path.join(root,"docs/studies/index.html")).href + "#bibtex-authors"});
    await until("document.querySelector('#author-heading a')");
    const authorRuns = require("../docs/studies/bibtex-authors/trial.json").runs;
    const expectedAuthorGrades = [1, 2].map(repeat => ["skill","none","neutral"].map(arm => {
      const status = authorRuns.find(row => row.repeat === repeat && row.arm === arm).status;
      return status[0].toUpperCase() + status.slice(1);
    }));
    assert.deepEqual(await evaluate("Array.from(document.querySelectorAll('#bibtex-authors tbody tr'), row => Array.from(row.cells).slice(1).map(cell => cell.textContent))"), expectedAuthorGrades);
    assert.ok(await evaluate("document.documentElement.scrollWidth <= innerWidth"));
    await evaluate("document.querySelector('#author-heading a').focus()");
    await cmd("Input.dispatchKeyEvent", {type:"keyDown",key:"Enter",code:"Enter",windowsVirtualKeyCode:13,text:"\r"});
    await cmd("Input.dispatchKeyEvent", {type:"keyUp",key:"Enter",code:"Enter",windowsVirtualKeyCode:13});
    await until("document.querySelector('#title')?.textContent.includes('group author')");
    await cmd("Page.navigate", {url:pathToFileURL(path.join(root,"docs/studies/index.html")).href + "#paired-evidence"});
    await until("document.querySelector('#paired-heading a')");
    const inspections = require("../docs/studies/paired-evidence/inspections.json");
    const reported = [1, 2].map(seed => ["skill","none","neutral"].map(arm =>
      String(inspections.find(row => row.seed === seed && row.arm === arm).submitted.incomplete)));
    assert.deepEqual(await evaluate("Array.from(document.querySelectorAll('#paired-evidence tbody tr'), row => Array.from(row.cells).slice(1).map(cell => cell.textContent))"), reported);
    assert.ok(await evaluate("document.documentElement.scrollWidth <= innerWidth"));
    await evaluate("document.querySelector('#paired-heading a').focus()");
    await cmd("Input.dispatchKeyEvent", {type:"keyDown",key:"Enter",code:"Enter",windowsVirtualKeyCode:13,text:"\r"});
    await cmd("Input.dispatchKeyEvent", {type:"keyUp",key:"Enter",code:"Enter",windowsVirtualKeyCode:13});
    await until("document.querySelector('#title')?.textContent.includes('paired evaluation')");
    assert.deepEqual(exceptions, []);
    console.log(
      "Verified desktop and mobile layouts, comparison, filtering, drill-down, file import and keyboard focus.",
    );
  } finally {
    if (child.exitCode === null && child.signalCode === null) {
      if (socket?.readyState === WebSocket.OPEN) {
        // Let Chrome flush its profile and stop its helper processes.
        const fallback = setTimeout(() => child.kill(), 5000);
        try {
          socket.send(JSON.stringify({ id: 0, method: "Browser.close" }));
          await stopped;
        } finally {
          clearTimeout(fallback);
        }
      } else {
        child.kill();
        await stopped;
      }
    }
    if (socket) socket.close();
    await fs.promises.rm(profile, {
      recursive: true,
      force: true,
      maxRetries: 5,
      retryDelay: 100,
    });
  }
}
main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
