"use strict";
const assert = require("node:assert/strict");
const {execFileSync} = require("node:child_process");
const path = require("node:path");
const fs = require("node:fs");
const {colors} = require("./request");
const {grade} = require("./grade");
const cwd = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "brand-swatch-"));
try {
  for (const [pair, pass] of [[["D97757", "788C5D"], true], [["788C5D", "D97757"], false]]) {
    execFileSync("python3", [path.join(__dirname, "render.py")], {cwd, input: JSON.stringify(pair)});
    const rows = JSON.parse(execFileSync("python3", [path.join(__dirname, "inspect_slide.py")], {cwd}));
    assert.deepEqual(rows, [["Primary",pair[0]],["Tertiary",pair[1]]]);
    const answer = JSON.stringify({primary: pair[0], tertiary: "#"+pair[1]});
    assert.equal(grade("swatch-fills", answer), pass);
    assert.deepEqual(colors("\x60\x60\x60json\n"+answer+"\n\x60\x60\x60"),pair);
  }
  assert.equal(colors('{"primary":"123456","tertiary":"bad"}'), null);
} finally { fs.rmSync(cwd, {recursive:true, force:true}); }
