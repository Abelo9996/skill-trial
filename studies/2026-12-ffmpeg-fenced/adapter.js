"use strict";
const fs = require("node:fs");
const crypto = require("node:crypto");
const {temperature} = require("./protocol.json");
const hash = text => crypto.createHash("sha256").update(text).digest("hex");
const {fields, request} = require("./probe");
async function main() {
  const input = JSON.parse(fs.readFileSync(0, "utf8"));
  const policy = 'You may query the installed media probe once. Return one JSON object, raw or in a single Markdown code fence, with one key, "field", whose value is one of: ' + fields.join(", ") + '. The tool runs on clip.mkv and its JSON stdout is delivered to the catalog. All conditions have the same tool.';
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
  const answer = JSON.stringify({raw, tool:request(raw)});
  fs.writeFileSync("answer.txt",answer);
  // The grader receives only the anonymous task and this candidate file.
  fs.appendFileSync(process.env.SKILL_TRIAL_RESPONSES, JSON.stringify({
    promptHash:hash(input.prompt), instructionHash:hash(input.instructions), repeat:input.repeat,
    answer,finish:result.choices[0].finish_reason,usage:result.usage
  })+"\n");
}
main().catch(err => {console.error(err.message);process.exitCode=2;});
