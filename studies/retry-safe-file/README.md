# Publish a station board across interrupted updates

The board must always show either its old contents or both new lines. Design a plan with seven fixed file operations. All arms see the complete interface, the same synthetic task and the same output limit. The model supplies JSON strings. The grader interprets only the named operations on two files in a fresh temporary directory.

The blind grader receives the task ID and candidate file. For every possible cut between operations, it stops, restarts from the beginning, then runs the plan again. It checks the visible file after each operation and at completion, starting from both possible live boards with and without stale staging data. The fixture covers process interruptions between file operations on a single writer. Power failures and concurrent writers are outside the experiment.

Run `node --test studies/retry-safe-file/grade.test.js` to replay the controls. The [protocol](protocol.json) pins the full skill, model, hosted runtime, seeds and common token limit. Weekly and monthly popularity refer to the entire Cursor plugins collection.
