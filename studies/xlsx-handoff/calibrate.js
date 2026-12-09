"use strict";
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {spawnSync,execFileSync} = require("node:child_process");
const assert = require("node:assert/strict");
const {request} = require("../xlsx-rich-text/request");
const {grade} = require("./grade");
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "handoff-controls-"));
try {
  for (const [value, expected] of [
    [{value:"Sam", rich_text:true}, true], [{value:"Sam"}, false],
    [{value:"Sam", rich_text:false}, false], [{value:"Jules", rich_text:true}, false],
    [{value:"Sam", rich_text:"yes"}, false],
    [{reviewer:"Sam", rich_text:true}, false],
  ]) {
    const answer = JSON.stringify(value);
    fs.writeFileSync(path.join(temp,"answer.txt"), answer);
    fs.rmSync(path.join(temp,"edited.xlsx"), {force:true});
    if (request(answer)) execFileSync("python3",[path.join(__dirname,"workbook.py"),"edit"],{cwd:temp,input:answer});
    const result = spawnSync(process.execPath,[path.join(__dirname,"grade.js")],{cwd:temp,
      input:JSON.stringify({task:"handoff-reviewer"}),env:{...process.env,SKILL_TRIAL_RESPONSES:path.join(temp,"responses.jsonl")}});
    assert.equal(result.status,expected ? 0 : 1, String(result.stderr));
    assert.equal(grade("handoff-reviewer",answer),expected);
  }
} finally {fs.rmSync(temp,{recursive:true,force:true});}
