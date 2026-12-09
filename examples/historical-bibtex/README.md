# A historical BibTeX export trial

Can a coding skill help an agent repair a citation exporter? This starter uses the ArxivScribe exporter immediately before a fix for truncated abstracts. A separate verifier asks Pandoc to import two synthetic records, then compares both full abstracts by citation ID. The pre-fix exporter fails the check and the merged exporter passes. Model outcomes are still open. [Original fix](https://github.com/Abelo9996/ArxivScribe/pull/18) · [Pre-fix source](https://github.com/Abelo9996/ArxivScribe/blob/06a5783d3298ef35a40c0010cde6940f4af69b4f/arxivscribe/export.py) · [Upstream MIT notice](https://github.com/Abelo9996/ArxivScribe/blob/06a5783d3298ef35a40c0010cde6940f4af69b4f/LICENSE)

From the Skill Trial checkout, use Python 3.9+, Pandoc, Node 22+ and an installed Ollama model. Preparation downloads and checks the pinned source. It starts no model. The two commands below create a one-task, three-condition trial and then run it.

~~~sh
python3 examples/historical-bibtex/prepare.py my-bibtex YOUR_INSTALLED_MODEL
node bin/skill-trial.js run my-bibtex/plan.json bibtex-results
~~~

The fixture contains only the pre-fix exporter. The answer, verifier, skill and repository history stay outside the copied workspace. The verifier reads only the task ID and grades the candidate Python file as trusted local code. Use an isolated execution environment appropriate for your adapter.

Open `bibtex-results/report.html` or load `trial.json` into the public report. To contribute a result, include the model digest, fixture revision, skill, budget and repeat count. A single task shows the workflow and can reveal a regression. [Public report](https://abelo9996.github.io/skill-trial/) · [Historical trial issue](https://github.com/Abelo9996/skill-trial/issues/1)
