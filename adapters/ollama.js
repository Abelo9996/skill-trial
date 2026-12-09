"use strict";
const fs = require("node:fs");
function fileName(value) {
  if (typeof value !== "string" || !/^[A-Za-z0-9_][A-Za-z0-9_.-]*$/.test(value))
    throw new Error("Use a plain filename in the fixture root.");
  return value;
}
async function complete(input, request = fetch) {
  const names = input.inputs.map(fileName);
  const target = fileName(input.output);
  const inputs = {};
  let remaining = 65536;
  for (const name of names) {
    const stat = fs.lstatSync(name);
    if (!stat.isFile() || stat.size > remaining)
      throw new Error("Expected up to 64 KiB of regular text input.");
    remaining -= stat.size;
    inputs[name] = fs.readFileSync(name, "utf8");
  }
  const messages = [
    {
      role: "system",
      content:
        "Return the complete contents of the requested output file as plain text. Do not wrap it in Markdown.",
    },
  ];
  if (input.instructions)
    messages.push({ role: "system", content: input.instructions });
  messages.push({
    role: "user",
    content: JSON.stringify({
      task: input.prompt,
      files: inputs,
      output: target,
    }),
  });
  const response = await request("http://127.0.0.1:11434/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: input.model,
      stream: false,
      messages,
      options: { seed: input.repeat, num_predict: input.maxOutputTokens },
    }),
  });
  if (!response.ok)
    throw new Error("Local model returned HTTP " + response.status);
  const answer = (await response.json()).message?.content;
  if (typeof answer !== "string")
    throw new Error("Local model returned no text.");
  if (fs.existsSync(target) && !fs.lstatSync(target).isFile())
    throw new Error("Output must be a regular file.");
  fs.writeFileSync(target, answer);
}
if (require.main === module) {
  Promise.resolve()
    .then(() => complete(JSON.parse(fs.readFileSync(0, "utf8"))))
    .catch((err) => {
      console.error(err.message);
      process.exitCode = 2;
    });
}
module.exports = { complete, fileName };
