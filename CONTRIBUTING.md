# Contributing

A small task where a plausible skill hurts is especially welcome. Describe the decision a maintainer would make differently after seeing your result.

For a task, include a redistributable pre-fix input, an independent verifier, and a clear user prompt. Keep the answer and fix history outside the agent workspace. For a new adapter, document the model, isolation, common budget and exactly what the grader sees. Share sanitized result data and obtain permission before sharing a private repository’s task names or prompts.

Run `npm test` on Node 22 or later. For a report change, regenerate the checked-in HTML with `node bin/skill-trial.js report docs/example.json docs/index.html`. Run `node test/browser.js` with Google Chrome installed. Set `CHROME_BIN` to use a different Chrome binary. To update the README image from the actual report, run `PREVIEW_PNG=docs/preview.png node test/browser.js`.

Include the verified outcome and the command used to reproduce it in your pull request.
