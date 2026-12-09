# Extract one table from a three-page PDF

Open [the synthetic ledger](fixture/ledger.pdf). Page two has two station counts. Can a model extract that page alone while keeping the counts under the same column heading?

Every condition can call the installed Poppler pdftotext tool once with the same page and layout options. The adapter accepts a JSON argument array, supplies the fixture filename and captures stdout. The pinned PDF skill is text in the model context. The verifier checks the heading, all three rows, the second column position and the absence of text from other pages. It receives the task ID and anonymous workspace. A missing model or tool is an infrastructure error.

The [protocol](protocol.json) fixes the model, runtime, temperature, two seeds and 192-token output cap. The [hosted workflow](../../.github/workflows/pdf-columns.yml) checks five controls before running the three conditions. Its artifact includes the model replies, tool outputs, grades and interactive report. This task measures page and layout selection on one text PDF.

Run the controls with Node 22 and Poppler using `node studies/pdf-columns/calibrate.js`. The ledger was typeset from [the original PostScript](ledger.ps) with Ghostscript.
