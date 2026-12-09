# Two popular skills on four small tasks

On December 9, 2026, we selected two skills from GitHub’s monthly Trending list whose outputs could be checked without running the upstream project’s commands. Collection stars measure attention to the whole repository. Each pilot evaluates one named skill. [GitHub monthly Trending](https://github.com/trending?since=monthly)

| Skill revision | Stars on the repository | Stars gained that month | Graded outcome |
| --- | ---: | ---: | --- |
| [Anthropic Brand Guidelines](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/brand-guidelines/SKILL.md) | 206,060 | 17,301 | Emit the two documented accent colors and the two ordered font stacks in separate JSON files. |
| [Obsidian JSON Canvas](https://github.com/obsidianmd/obsidian-skills/blob/9c9560a870fd490b0e1a847f2c8401a50e2d931d/plugins/obsidian/skills/json-canvas/SKILL.md) | 57,481 | 6,464 | Emit a correctly directed two-card canvas and a separate file-reference canvas with valid geometry. |

We fixed the tasks, checks and budgets before collecting answers. The two studies address different questions. Brand tokens test access to reference facts. Canvas tasks test a subset of file-format behavior. The grader accepts equivalent IDs, placements and JSON formatting. The requested file must parse directly as JSON. These checks do not measure visual taste, every schema rule or performance within the upstream projects’ full tool environments.

Each task runs twice with seeds 1 and 2 in each of three conditions. The real condition uses the entire pinned SKILL.md. The controls use no skill and task-irrelevant text with the same word count. Token counts can differ. Skill Trial randomizes condition order, starts a fresh workspace for each answer and passes the task ID and candidate file to a separate verifier. The saved answer and token counts are available for every attempt. A replay step must reproduce every pass or fail before publication.

The model is [Qwen2.5-Coder-1.5B-Instruct GGUF](https://huggingface.co/Qwen/Qwen2.5-Coder-1.5B-Instruct-GGUF/tree/f86cb2c1fa58255f8052cc32aeede1b7482d4361), Q4_K_M. We use three CPU threads, an 8,192-token context, temperature 0.2 and at most 384 output tokens per attempt. Seeds match across conditions. Each request starts with a fresh message history. The model has no tools or browsing. Model, runtime and skill file checksums are pinned in [protocol.json](protocol.json). Two task families per skill on one model provide a pilot, with limited power to estimate general performance.

## Reproduce

Use the **Popular skill pilot** GitHub Actions workflow, or run the following on Ubuntu 24.04 x86-64 with Node 22 and about 2 GB of free disk space. The script fetches the pinned binary and model, launches a loopback model server and stops it when the trial exits.

```sh
node --test studies/2026-12-popular/grade.test.js
bash studies/2026-12-popular/hosted.sh /tmp/skill-trial-december-run
```

Choose a fresh output directory. Each result folder under `publish/` contains a portable HTML report, trial JSON and the complete model answers with usage and finish reason. Regrade the answers before interpreting a claim. A useful independent follow-up adds unfamiliar tasks or another pinned model and reports all three conditions.
