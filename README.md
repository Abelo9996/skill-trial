# Skill Trial

Agent skill benchmark for coding teams. Run the same task with the skill, no skill and neutral instructions, then inspect all 3 outcomes.

<a href="https://abelo9996.github.io/skill-trial/studies/">
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/walkthrough-cover.png">
  <img src="docs/walkthrough.gif" alt="Open the saved Brand Guidelines trial to compare requested colors with the actual slides" width="880">
</picture>
</a>

[Watch the trial walkthrough](https://abelo9996.github.io/skill-trial/watch.html)

**[See the measured popular skills →](https://abelo9996.github.io/skill-trial/studies/)** · [Open the scripted example](https://abelo9996.github.io/skill-trial/) · [Run your own trial](#run-your-own-trial)

In the [XLSX packing-list trial](https://abelo9996.github.io/skill-trial/studies/#xlsx-rich-text), all six original requests failed before saving a workbook. Accepting one field alias on the same replies let both neutral attempts preserve inline bold. Both no-skill attempts flattened the note. Open the two workbooks to compare the saved formatting.

In the [shift handoff replication](https://abelo9996.github.io/skill-trial/studies/#xlsx-handoff), all six workbooks changed the reviewer and lost the same italic word. Compare the starting sheet with the saved edit, then inspect the six replies and blind grades.

In the [PDF extraction comparison](https://abelo9996.github.io/skill-trial/studies/#pdf-columns), all three conditions tied at 0/2 with an option array. With named fields on the same task, both controls extracted page two twice. The skill scored 0/2 by including page one both times. Open either row to explore the matched attempts.

In the [two-swatch slide trial](https://abelo9996.github.io/skill-trial/studies/#brand-slide), the skill selected the primary orange twice and substituted blue for the requested green. All three conditions scored 0/2 on the saved slides. Open the swatches to inspect each color and download the PowerPoint file.


[![A Skill Trial report comparing three conditions on six CSV tasks. The real skill improved three tasks and regressed on one.](docs/preview.png)](https://abelo9996.github.io/skill-trial/)

In the [station-board trial](https://abelo9996.github.io/skill-trial/studies/#retry-safe-file), every raw reply failed JSON parsing. Removing the Markdown fence revealed two plans that kept the board readable through every interruption. The skill and no-skill conditions each produced one.

The [historical citation trial](https://abelo9996.github.io/skill-trial/studies/#bibtex-year) asked for a two-case regression test. Every reply supplied three cases. Both skill replies predicted the exported year correctly on all three records. Both controls invented a year for a malformed date. [Replay the two exporter revisions](studies/bibtex-year). In the [group author replication](https://abelo9996.github.io/skill-trial/studies/#bibtex-authors), all three conditions gave the same answer on each seed and tied at 1/2. Compare the six blind grades with the author counts from Pybtex.

In the [paired evaluation audit](https://abelo9996.github.io/skill-trial/studies/#paired-evidence), all six answers recommended adoption despite incomplete evidence. Compare the reported missing-pair counts with the blind verifier and its six input rows.

## Five popular skills, 78 model attempts

Read the cases, controls and limits behind the published comparisons.

[Five popular skills, 78 model attempts in the reference](docs/REFERENCE.md#five-popular-skills-78-model-attempts).

## Try it in a minute

You need Node.js 22 or later. The demo runs offline, uses a deterministic scripted adapter, and installs no dependencies.

```sh
git clone https://github.com/Abelo9996/skill-trial.git
cd skill-trial
node bin/skill-trial.js demo trial-output
```

Open `trial-output/report.html` in your browser. It is a self-contained file you can attach to a code review. The report also opens other trial JSON files on your device.

In the example, the real skill passes **5/6** tasks. Both controls pass **3/6**. The skill fixes three quoting cases, breaks a tab-delimited file, and leaves two tasks unchanged. Click **Show tasks → Regressed**, then open **Tab-separated contact list** to see the failure. The observed change is **+33.3 percentage points**. These six fixture checks establish the behavior of the scripted adapter. They provide no estimate of a live model’s performance.

## Run your own trial

[Run your own trial in the reference](docs/REFERENCE.md#run-your-own-trial).

## Import existing rerun-bench runs

Already ran the three conditions on historical fixes? Supply three result directories in the order below. Each contains `meta.json` and `runs.jsonl`. [rerun-bench](https://github.com/Abelo9996/rerun-bench)

```sh
node bin/skill-trial.js import-rerun "My parser fixes" runs/skill runs/no-skill runs/neutral imported-results
node bin/skill-trial.js report imported-results/trial.json report.html
```

Resumed runs can plan different repeat counts for different tasks. The report counts only the repeats planned for each task. The importer checks matching task IDs, per-task repeat targets, seeds, agent options and versions. It pairs each observation by task ID and run index. The experimenter is responsible for assigning conditions and keeping budgets and tasks comparable. Only task IDs, repeat numbers, pass/fail/error outcomes and basic trial metadata appear in the exported data. Review task names and titles before sharing.

## Interpret the result

- **Change in pass rate** is the real skill’s pass rate minus the selected baseline, in percentage points. Each task gets equal weight.
- **Improved, regressed and unchanged** describe how the skill’s pass count changed within each task. An improved average can hide a regression.
- **Matched repeats** require all three verifier outcomes. A missing or errored arm excludes that repeat from all three rates. The drill-down still shows it.
- **Strength of evidence** uses a two-sided exact sign test over task directions, excluding ties. Repeats on one task do not create more independent tasks. Both baseline comparisons are exploratory. Small suites, related tasks and missing results limit generalization.

[Contribute a fixture, verifier or report improvement](CONTRIBUTING.md)
