"use strict";
(() => {
  const $ = (id) => document.getElementById(id);
  const node = (tag, text, cls) => {
    const e = document.createElement(tag);
    if (text !== undefined) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  };
  const sources = {
    scripted: "Scripted example · no language model",
    experiment: "Recorded experiment",
    imported: "Imported rerun-bench experiment",
  };
  let data,
    summary,
    baseline = "none";
  function points(n) {
    if (n === null) return "—";
    const v = Math.round(Math.abs(n) * 10) / 10;
    return (n > 0 ? "+" : n < 0 ? "−" : "") + v;
  }
  function renderTasks(limit = 50) {
    const host = $("rows");
    host.replaceChildren();
    const filter = $("filter").value;
    const direction = (task) =>
      task.complete ? Math.sign(task.counts.skill - task.counts[baseline]) : 0;
    const ordered = [...summary.tasks].sort(
      (a, b) => Number(direction(b) < 0) - Number(direction(a) < 0),
    );
    for (const task of ordered) {
      const delta = task.complete
        ? (100 * (task.counts.skill - task.counts[baseline])) / task.complete
        : null;
      const type =
        delta == null
          ? "unscored"
          : delta > 0
            ? "better"
            : delta < 0
              ? "worse"
              : "tied";
      const incomplete = task.complete < task.repeats;
      if (filter === "incomplete" ? !incomplete : filter !== "all" && filter !== type)
        continue;
      if (host.children.length === limit) {
        const more = node("button", "Show more tasks");
        more.type = "button";
        more.onclick = () => renderTasks(limit + 50);
        host.append(more);
        break;
      }
      const row = node("details", undefined, "task"),
        head = node("summary");
      head.append(
        node("strong", task.title, "taskname"),
        node(
          "span",
          {
            better: "↑ Improved",
            worse: "↓ Regressed",
            tied: "= Unchanged",
            unscored: "? Unscored",
          }[type],
          "tag " + type,
        ),
        node(
          "span",
          delta === null ? "—" : points(delta) + " pp",
          "difference",
        ),
      );
      if (incomplete) {
        const coverage = node("small", task.complete + " / " + task.repeats + " matched", "row-coverage");
        head.querySelector(".taskname").append(coverage);
      }
      row.append(head);
      row.ontoggle = () => {
        if (!row.open || row.querySelector("table")) return;
        const body = node("div", undefined, "detail-body");
        body.append(
          node(
            "p",
            task.complete +
              " of " +
              task.repeats +
              " complete repeats. Change is measured against " +
              labels[baseline].toLowerCase() +
              ".",
          ),
        );
        const table = node("table");
        table.setAttribute("aria-label", task.title + " repeat outcomes");
        const header = table.createTHead().insertRow();
        for (const text of ["Repeat", ...arms.map((a) => labels[a])])
          header.append(node("th", text));
        const tbody = table.createTBody();
        const display = { pass: "Pass", fail: "Fail", error: "Error" };
        for (let i = 1; i <= task.repeats; i++) {
          const block = task.blocks.get(i) || {},
            tr = tbody.insertRow();
          tr.append(node("th", String(i)));
          for (const arm of arms) {
            const stage = block.errorStages?.[arm];
            const outcome = stage ? "Error (" + stage + ")" : display[block[arm]];
            tr.append(node("td", outcome || "Missing"));
          }
        }
        body.append(table);
        row.append(body);
      };
      host.append(row);
    }
    if (!host.children.length)
      host.append(node("p", "No tasks match this filter.", "empty"));
  }
  function render() {
    const c = contrast(summary, baseline);
    $("source").textContent = sources[data.kind];
    $("title").textContent = data.title;
    $("context").textContent = [
      data.model,
      summary.tasks.length + " tasks",
      (summary.tasks.some(task => task.repeats !== data.repeats) ? "Up to " : "") +
        data.repeats + " repeat" +
        (data.repeats === 1 ? "" : "s") +
        " per condition",
      Number.isSafeInteger(data.skillWords)
        ? data.skillWords + " words in each text condition"
        : "",
    ]
      .filter(Boolean)
      .join("  ·  ");
    $("delta").replaceChildren(
      document.createTextNode(points(c.delta)),
      node("small", "points"),
    );
    $("verdict").textContent =
      c.delta === null
        ? "Waiting for a complete three-way repeat."
        : "Against " +
          labels[baseline].toLowerCase() +
          ", the skill improved " +
          c.better +
          " " +
          (c.better === 1 ? "task" : "tasks") +
          ", regressed on " +
          c.worse +
          ", and tied on " +
          c.tied +
          ".";
    $("bars").replaceChildren();
    for (const arm of arms) {
      const rate = summary.rates[arm],
        line = node("div", undefined, "bar"),
        label = node("div", undefined, "bar-label");
      label.append(
        node("span", labels[arm]),
        node(
          "strong",
          rate === null ? "—" : Math.round(rate * 1000) / 10 + "%",
        ),
      );
      const track = node("div", undefined, "track"),
        fill = node("span", undefined, "fill");
      fill.style.width = (rate || 0) * 100 + "%";
      track.append(fill);
      line.append(label, track);
      $("bars").append(line);
    }
    const weak = c.p >= 0.05 || summary.complete < summary.planned;
    $("evidence-head").textContent =
      data.kind === "scripted"
        ? "Example result from a scripted adapter"
        : !summary.included
          ? "No scored tasks"
          : weak
            ? "Evidence is inconclusive"
            : "Task directions favor " +
              (c.better > c.worse
                ? "the real skill"
                : labels[baseline].toLowerCase());
    $("evidence-note").textContent =
      data.kind === "scripted"
        ? "These are actual fixture checks. A live agent could behave differently."
        : summary.complete < summary.planned
          ? "At least one repeat is missing or errored. Inspect the task rows before interpreting the difference."
          : "Exploratory comparison across the tasks in this report. Open the method for the sign test.";
    $("coverage").textContent =
      summary.complete + " / " + summary.planned + " matched repeats";
    $("test").textContent =
      "Exact sign-test p = " +
      Number(c.p.toPrecision(4)) +
      " against " +
      labels[baseline].toLowerCase() +
      ". Each comparison is exploratory. The result does not establish performance on another repository.";
    $("source-note").textContent = {
      scripted:
        "A deterministic script applied a CSV parsing rule. Both text conditions have the same word count. The rule helps with quoting and breaks a tab-delimited fixture.",
      experiment:
        "The supplied adapter ran in fresh fixture copies. All three conditions used the configured trial budget and an independent verifier. The adapter controls model selection and any external state.",
      imported:
        "The importer checked matching run metadata and stripped transcript content. Condition assignment, instruction lengths and grader independence are supplied by the experimenter.",
    }[data.kind];
    for (const btn of document.querySelectorAll("[data-base]"))
      btn.setAttribute("aria-pressed", String(btn.dataset.base === baseline));
    renderTasks();
  }
  function load(v) {
    const validated = analyze(v);
    data = v;
    summary = validated;
    baseline = "none";
    $("filter").value = "all";
    $("error").hidden = true;
    render();
  }
  for (const btn of document.querySelectorAll("[data-base]"))
    btn.onclick = () => {
      baseline = btn.dataset.base;
      render();
    };
  $("filter").onchange = () => renderTasks();
  $("open").onclick = () => $("file").click();
  $("file").onchange = async (event) => {
    const f = event.target.files[0];
    if (!f) return;
    try {
      ensure(
        f.size <= 16 * 1024 * 1024,
        "Choose a trial JSON smaller than 16 MB.",
      );
      load(JSON.parse(await f.text()));
    } catch (err) {
      $("error").textContent = "Could not open trial. " + err.message;
      $("error").hidden = false;
    }
    event.target.value = "";
  };
  $("download").onclick = () => {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2) + "\n"], {
        type: "application/json",
      }),
    );
    const a = node("a");
    a.href = url;
    a.download = "trial.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  load(JSON.parse($("trial-data").textContent));
})();
