# Does a cell edit preserve the words in bold?

A packing list has a destination and a handling note. The task is to change the destination while preserving the note, including its inline emphasis. The same tool in every condition edits B1 with openpyxl 3.1.5. The model chooses the text and may set the loader’s rich_text option. The workbook contains no formulas.

The blind verifier receives the task ID and reads the saved workbook XML. It checks the destination, the three original text runs and which one is bold. Calibration includes a flattened note with visually identical words, the wrong destination, and an invalid tool request. Model responses become data for the edit tool. The workflow archives the generated workbooks, inspections and raw responses.

Run the XLSX rich text pilot workflow on a fork to repeat the comparison. The protocol fixes the model revision, two seeds and one 192-token tool request per attempt. The task measures this workbook edit through this tool.
