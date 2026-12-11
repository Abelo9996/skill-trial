# Skill Trial

Agent skill benchmark for coding teams. Run the same task with the skill, no skill and neutral instructions, then inspect all 3 outcomes.

[![A recorded skill trial showing the result and its controls](docs/walkthrough-cover.png)](https://abelo9996.github.io/skill-trial/studies/)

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

On a pinned Qwen2.5-Coder-1.5B-Instruct model, the Brand Guidelines skill supplied the correct colors and font stacks in all four attempts. The original raw-JSON grader rejected all four because the model wrapped the answer in Markdown. Removing one outer fence in a separate replay recovered four correct files with the skill and zero with either control.

The Obsidian JSON Canvas skill produced two usable linked-note files after the same replay. Its other two files had overlapping cards. The Superpowers skill invoked the verification tool on two of four attempts. The no-skill control also invoked it twice. The public reports preserve original grades, tool use, the post-hoc formatting diagnostic and every answer. [Explore the pilots](https://abelo9996.github.io/skill-trial/studies/)

In the Defuddle extraction pilot, all three conditions scored 0/4. Every request stopped at argument validation. One neutral request used a valid CLI option order that the adapter rejected. The raw requests and the separate CLI check are available with the [Defuddle report](https://abelo9996.github.io/skill-trial/studies/defuddle/).

A [fresh title-only replication](https://abelo9996.github.io/skill-trial/studies/defuddle-title/) accepted either option order and gave all three arms the same JSON example. The skill passed 0/2. Both controls passed 2/2. The two skill responses used an unsupported flag and a JSON object in place of an argument array. [Inspect all six requests and tool outputs](docs/studies/defuddle-title/answers.json).

The [FFmpeg metadata pilot](https://abelo9996.github.io/skill-trial/studies/ffmpeg-metadata/) gave all arms access to the installed probe on a synthetic clip. The real skill passed 0/4, no skill passed 0/4 and neutral text passed 0/4. All 12 responses wrapped the field in Markdown, so none invoked the tool. The skill also added an unsupported property on every attempt. [Inspect the tool requests and outputs](docs/studies/ffmpeg-metadata/answers.json).

On a different clip, the [fence-aware FFmpeg replication](https://abelo9996.github.io/skill-trial/studies/ffmpeg-fenced/) accepted a single JSON object inside a code fence. The real skill passed 0/4, no skill 4/4 and neutral text 4/4. All four skill replies added an unsupported property. The two tasks used the same pinned model and budget in every condition. [Inspect the requests and probe outputs](docs/studies/ffmpeg-fenced/answers.json).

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

For an experiment with a real model, start a local Ollama server and choose a model you already have installed. The adapter calls the loopback chat endpoint. Generation uses local compute only when you explicitly run the trial. [Ollama chat API](https://docs.ollama.com/api/chat)

```sh
node bin/skill-trial.js init my-trial YOUR_INSTALLED_MODEL
```

1. Replace `my-trial/SKILL.md` with the skill you want to test. Optional `neutral` in the plan points to your own task-irrelevant text of the same word count. The default generates neutral prose.
2. Edit `my-trial/plan.json`. Each task has an ID, title, user prompt and a fixture directory. For a historical fix, export a small **pre-fix** fixture, put the known regression check in the verifier, and keep solution commits and test answers outside the fixture. Use unseen tasks where possible.
3. The bundled local-model adapter reads the task’s `inputs` (default `["input.txt"]`) and writes its answer to `output` (default `"output.json"`). To repair a single source file, for example, use `"inputs": ["slug.py"], "output": "slug.py"`. Its file contract supports regular text files at the fixture root. Use your own Node adapter for an existing coding-agent harness or multi-file edits.
4. Update `verify.js` to read the candidate from the working directory and grade it against your independent check. Set repeats, wall-time limit and output token budget in the plan. Three repeats on six tasks make 54 adapter calls. Start with one task and one repeat to check your setup.
5. Run the experiment and open the printed report path.

```sh
node bin/skill-trial.js run my-trial/plan.json my-results
```

Each condition gets a fresh copy of the same fixture. The runner shuffles task order within each repeat and condition order within each task. Agent input includes the prompt, instructions, model, repeat number and budget. The verifier receives only the task ID on stdin and the candidate workspace as its current directory. Verifier exit 0 means pass, 1 means fail, and any other exit or timeout means error. Adapter failures also count as errors. Open the repeat table to see whether the adapter or the verifier returned an error. Older files and imported results can show an error without a recorded stage. The runner saves each observation to `trial.json`. After an interrupted trial you can render the partial file. Start fresh trial outputs in a new directory.

The harness runs trusted local adapters and verifiers as ordinary processes. They can access the host. For a blinded trial, keep model sessions independent, avoid globally loaded skills, and keep the verifier and answer key outside the agent’s accessible environment. Word matching controls instruction length approximately. Token counts can still differ. The bundled adapter sets the same output token budget, model and repeat seed for all three conditions.

For a pre-fix source file and an independently checked grader, try the [historical BibTeX export trial](examples/historical-bibtex/). Its setup verifies the source revision before you run a model.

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
