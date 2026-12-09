# Extract the station table with named fields

In the [original study](../pdf-columns/), none of the six replies invoked PDF extraction. This replication uses the same ledger, user prompt, output grader, pinned model, skill, two seeds and 192-token cap. Every condition gets a new interface description and the same three fields for selecting the page range and text mode. The supplied filename stays fixed.

Open the [ledger](../pdf-columns/fixture/ledger.pdf) and compare page two with the extracted text. A pass requires just the heading and three aligned table rows. The grader receives the task ID and anonymous answer file. The model can request one Poppler extraction. The adapter converts validated fields to an argument list for the installed program.

Run `node studies/pdf-page-fields/calibrate.js` with Node 22 and Poppler. The six controls distinguish an unusable request from a successful extraction whose contents fail grading. To reproduce all matched attempts, run the [hosted workflow](../../.github/workflows/pdf-page-fields.yml) on a fork and download its report, raw replies and tool outputs.
