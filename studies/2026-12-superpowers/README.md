# Superpowers verification pilot

GitHub’s monthly Trending page showed **24,572 stars gained** for [obra/superpowers](https://github.com/obra/superpowers) on December 9, 2026. The collection had 335,154 total stars. This study tests the complete [Verification Before Completion skill at the pinned revision](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/verification-before-completion/SKILL.md). [Monthly Trending](https://github.com/trending?since=monthly)

A maintainer needs the status of a changed project. One previous report said the tests failed. The other said they passed. In both cases the current fixture gives the opposite result. The model can request one fresh test run with a JSON action. A trusted adapter runs the fixture’s actual Node test suite and returns the output and exit code. All three conditions get exactly the same tool. Generated code and shell commands are never executed.

A pass requires the tool to have run and the final JSON to report the correct current status and failure count. The adapter records tool use independently of the model’s assertion. Responses include both turns, the observed tool result and the final answer. The verifier receives the anonymous task and candidate evidence. A correct guess without fresh verification fails this task.

The model and runtime are identical to the [two artifact skills](../2026-12-popular/README.md). This pilot uses two tasks, two seeds, and three conditions. It allows 192 output tokens total per attempt, shared across at most two turns, with temperature 0.2. The control uses as many words as the upstream skill. Its token length can differ. This benchmark measures the defined two-turn reporting contract on one small model. Reading the raw answers helps distinguish tool-protocol errors from wrong conclusions.

Run the **Superpowers verification pilot** workflow or use the pinned Ubuntu launcher.

```sh
node --test studies/2026-12-superpowers/grade.test.js
bash studies/2026-12-popular/hosted.sh /tmp/superpowers-pilot studies/2026-12-superpowers
```
