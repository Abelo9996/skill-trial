# Test an exported citation year

A reader of an undated article received a BibTeX entry dated 2024. This pilot asks the model to write two observable assertions for a synthetic three-record fixture drawn from [ArxivScribe issue 13](https://github.com/Abelo9996/ArxivScribe/issues/13). All arms see the same pre-fix line, dates and public behavior. Only the grader receives the saved exporter results. The task measures regression-test design.

The pinned Cursor **Test Behavior, Not Implementation** skill asks for a test through the public interface. It requires no external tools. Repository popularity describes the entire Cursor plugins collection. See the [protocol](protocol.json) for the two seeds, model digest, output limit, skill revision and dated Trending observation.

## Reproduce the blind grade

From this directory in a skill-trial checkout, materialize both original exporters in a temporary directory and capture the year fields. Compare the two outputs to [observations.json](observations.json). The grader accepts raw JSON or one outer JSON fence. A passing pair rejects the pre-fix exporter, accepts the fixed one and protects a genuinely dated record.

```sh
work=$(mktemp -d)
git clone https://github.com/Abelo9996/ArxivScribe.git "$work/source"
git -C "$work/source" show 405985abaa66a75be41869646db947643d3e64f2:arxivscribe/export.py > "$work/before.py"
git -C "$work/source" show 53929b1aa788f56d418d094e722ae2f20ba2d92b:arxivscribe/export.py > "$work/fixed.py"
python3 capture.py "$work/before.py"
python3 capture.py "$work/fixed.py"
node --test grade.test.js
```

The [historical fix](https://github.com/Abelo9996/ArxivScribe/pull/14) and its regression tests stay outside the prompt. The hosted runner gives all arms the same CPU model, context, temperature, output limit and matched seeds. Download its artifact for the raw replies and interactive report. To extend the comparison, supply a different historical bug with a documented user-visible failure and an independently captured fixed result.
