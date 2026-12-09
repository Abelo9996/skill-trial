"use strict";
const fs = require("node:fs");
const crypto = require("node:crypto");
const {temperature} = require("./protocol.json");
const hash = text => crypto.createHash("sha256").update(text).digest("hex");
const {extract} = require("./tool");
async function main() {
  const input = JSON.parse(fs.readFileSync(0, "utf8"));
  const policy = "You have one call to Poppler pdftotext. Reply with one JSON object with exactly three fields: firstPage and lastPage (integers from 1 to 3), and mode (one of layout, raw or default). The tool supplies the filename and writes stdout as your answer. A single JSON fence is accepted.";
  const messages = [
    {role:"system",content:[policy,input.instructions].filter(Boolean).join("\n\n")},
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
  const raw = result.choices?.[0]?.message?.content;
  if (typeof raw !== "string" || !result.usage) throw new Error("Missing model answer or usage");
  const answer = JSON.stringify({raw, tool:extract(raw)});
  fs.writeFileSync("answer.txt",answer);
  // The grader receives only the anonymous task and this candidate file.
  fs.appendFileSync(process.env.SKILL_TRIAL_RESPONSES, JSON.stringify({
    promptHash:hash(input.prompt), instructionHash:hash(input.instructions), repeat:input.repeat,
    answer,finish:result.choices[0].finish_reason,usage:result.usage
  })+"\n");
}
main().catch(err => {console.error(err.message);process.exitCode=2;});
