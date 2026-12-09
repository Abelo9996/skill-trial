# Defuddle extraction pilot

Can the pinned Defuddle skill help a small model deliver the readable body of a page or just its title? The input is a synthetic HTML article with a navigation menu, a section heading and a footer. The model selects arguments for an installed Defuddle CLI. Its stdout becomes the deliverable. This measures tool selection on two requests.

The [skill collection](https://github.com/obsidianmd/obsidian-skills) had 57,487 stars on December 9, 2026. GitHub Trending reported 6,464 gained that month and did not list it in the weekly sample. Both figures describe the whole collection. The protocol records the reviewed skill revision and digest.

Each arm receives the same CLI help, fixture, model revision and 384-token output budget. The common runner uses an 8,192-token context and two repeat seeds. An empty prompt addition and a word-count-matched neutral passage are the controls. The adapter accepts an argument array, optionally wrapped in a single JSON fence, for the one local input. Only a fixed set of read operations is available. The grader receives a task ID and reads the tool record. The Markdown task requires the heading, content from both paragraphs and removal of page furniture. The title task requires the title alone. A malformed request yields a failed attempt. Runtime errors count as missing evidence.

From the repository root, run the calibrated tool checks with Node 22:

    npm ci --ignore-scripts --prefix studies/2026-12-defuddle
    node --test studies/2026-12-defuddle/grade.test.js

The Defuddle extraction pilot workflow runs the model on a standard Ubuntu runner and uploads raw answers, tool output, matched verdicts and a standalone interactive HTML report. To contribute an independent replication, submit a redistributable HTML fixture and a grader that accepts its intended output and rejects a plausible wrong one.
