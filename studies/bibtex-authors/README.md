# Count authors after a BibTeX import

An organization whose name contains “and” could turn into two authors when a reader imported an ArxivScribe citation. This independent fixture tests the same Cursor testing skill as the [citation-year pilot](../bibtex-year). A correct suite catches the broken group name and checks at least one ordinary name. It can use two or three distinct records.

The [protocol](protocol.json) fixes the prompt, skill text digest, model, two matched seeds and 192-token output budget. The blind grader sees the task and the candidate assertions. It compares them with [counts from Pybtex](observations.json). The skill runs as model input and requires no additional tools. Popularity describes Cursor’s entire plugins collection.

## Reproduce the expected counts

In an isolated Python environment, install `pybtex==0.25.1`. From this directory, run:

```sh
git clone https://github.com/Abelo9996/ArxivScribe.git exporter
git -C exporter show d38cc2acad63bb2dffc9d31c5c6434101a5a24a8:arxivscribe/export.py > before.py
git -C exporter show 8a9d878bbfea30b995af4d8b98fe3f1f70cf1a29:arxivscribe/export.py > fixed.py
python capture.py before.py
python capture.py fixed.py
node --test grade.test.js
```

The original exporter gives three authors for Harbor and Coast Unit with Jo Lee. The fixed exporter gives two. The ordinary pair and solo cases keep their counts in both revisions. An independent follow-up can test author order or exact names, which the count alone cannot establish.
