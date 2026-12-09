# Defuddle title replication

The original adapter rejected a neutral answer whose option order the pinned CLI accepts. This follow-up measures the same title request with a flexible argument order and a JSON example shared by all three conditions. The example requests the default output. The model must still choose how to extract the title.

The fixture, blind exact-title grader, model and runtime digests, two repeat seeds, temperature, CLI help and 384-token output limit come from the original study. This is a fresh six-request pilot on a single task. Both interface changes are applied together. Compare arms within this run. The original twelve observations remain available in the [first report](../../docs/studies/defuddle/index.html).

Install the pinned tool with `npm ci --ignore-scripts --prefix studies/2026-12-defuddle`. Run `node --test studies/2026-12-defuddle-title/grade.test.js` from the repository root. The hosted workflow saves each model response, the extraction result, and the three-condition report.
