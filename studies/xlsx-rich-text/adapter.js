"use strict";
const fs = require("node:fs");
const crypto = require("node:crypto");
const {temperature} = require("./protocol.json");
const hash = text => crypto.createHash("sha256").update(text).digest("hex");
async function main() {
  const input = JSON.parse(fs.readFileSync(0, "utf8"));
  const messages = [
    {role:"system",content:["You have one workbook edit tool. Your reply supplies its arguments as a JSON object, raw or inside one JSON fence. Required value is plain destination text (letters, numbers, spaces, periods or hyphens, at most 80 characters). Optional rich_text is a boolean passed to openpyxl.load_workbook and defaults to false. The tool opens packing.xlsx, sets Packing!B1 to value and saves edited.xlsx. Supply only the supported arguments.",input.instructions].filter(Boolean).join("\n\n")},
    {role:"user",content:input.prompt}
  ];
  const response = await fetch("http://127.0.0.1:8080/v1/chat/completions",{
    method:"POST", headers:{"Content-Type":"application/json"},
    body:JSON.stringify({model:"pilot", messages, max_tokens:input.maxOutputTokens,
      temperature, seed:input.repeat, stream:false, cache_prompt:false}),
    signal:AbortSignal.timeout(170000)
  });
  if (!response.ok) throw new Error("Inference HTTP " + response.status + ": " + (await response.text()).slice(0,350));
  const result = await response.json();
  const answer = result.choices?.[0]?.message?.content;
  if (typeof answer !== "string" || !result.usage) throw new Error("Missing model answer or usage");
  fs.writeFileSync("answer.txt",answer);
  const edit = require("./request").request(answer);
  if (edit) require("node:child_process").execFileSync("python3",
    [require("node:path").join(__dirname, "workbook.py"), "edit"], {input:JSON.stringify(edit)});
  fs.appendFileSync(process.env.SKILL_TRIAL_RESPONSES, JSON.stringify({
    promptHash:hash(input.prompt), instructionHash:hash(input.instructions), repeat:input.repeat,
    answer,finish:result.choices[0].finish_reason,usage:result.usage
  })+"\n");
}
main().catch(err => {console.error(err.message);process.exitCode=2;});
