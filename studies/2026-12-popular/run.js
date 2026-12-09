"use strict";
const fs = require("node:fs");
const path = require("node:path");
const {execFileSync} = require("node:child_process");
const crypto = require("node:crypto");
const studyDir = process.argv[3] ? path.resolve(process.argv[3]) : __dirname;
const spec = require(path.join(studyDir,"protocol.json"));
const {grade} = require(path.join(studyDir,"grade.js"));
const {neutralText,wordCount} = require("../../lib/trial");
const {analyze,contrast} = require("../../lib/analysis");
const hash = s => crypto.createHash("sha256").update(s).digest("hex");
async function main() {
  const out = path.resolve(process.argv[2]);
  fs.mkdirSync(out);
  const summary = [];
  for (const study of spec.studies) {
    const dir = path.join(out,study.slug);
    const fixture = path.join(dir,"fixture");
    fs.mkdirSync(fixture,{recursive:true});
    const url = "https://raw.githubusercontent.com/"+study.repo+"/"+study.revision+"/"+study.path;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Failed to fetch pinned skill: "+res.status);
    const bytes = Buffer.from(await res.arrayBuffer());
    if (hash(bytes)!==study.sha256) throw new Error("Skill digest mismatch");
    const skill = bytes.toString("utf8").trim();
    fs.writeFileSync(path.join(dir,"SKILL.md"),bytes);
    const plan={title:study.title,model:spec.model,skill:"SKILL.md",adapter:path.join(studyDir,"adapter.js"),
      verifier:path.join(studyDir,"grade.js"),repeats:spec.repeats,maxOutputTokens:spec.maxOutputTokens,
      timeoutSeconds:180,tasks:study.tasks.map(task=>({...task,fixture:task.fixture ? path.resolve(studyDir,task.fixture) : fixture}))};
    const planFile=path.join(dir,"plan.json");
    fs.writeFileSync(planFile,JSON.stringify(plan));
    const log=path.join(dir,"responses.jsonl");
    execFileSync(process.execPath,[path.resolve(__dirname,"../../bin/skill-trial.js"),"run",planFile,path.join(dir,"result")],
      {stdio:"inherit",env:{...process.env,SKILL_TRIAL_RESPONSES:log}});
    const data=JSON.parse(fs.readFileSync(path.join(dir,"result/trial.json")));
    const responses=fs.readFileSync(log,"utf8").trim().split("\n").map(JSON.parse);
    const byCondition = new Map([[hash(skill),"skill"],[hash(""),"none"],[hash(neutralText(wordCount(skill))),"neutral"]]);
    const audited=responses.map(r=>{
      const task=study.tasks.find(t=>hash(t.prompt)===r.promptHash);
      const arm=byCondition.get(r.instructionHash);
      if (!task || !arm) throw new Error("Unknown prompt or condition");
      return {task:task.id,arm,repeat:r.repeat,status:grade(task.id,r.answer)?"pass":"fail",answer:r.answer,finish:r.finish,usage:r.usage};
    });
    const keys=rows=>rows.map(r=>[r.task,r.arm,r.repeat,r.status].join("/")).sort();
    if (JSON.stringify(keys(audited))!==JSON.stringify(keys(data.runs))) throw new Error("Regrading saved answers disagrees with the trial or a request failed.");
    const stats=analyze(data);
    if(stats.complete!==stats.planned) throw new Error("Incomplete matched trial");
    const results=path.join(out,"publish",study.slug);
    fs.mkdirSync(results,{recursive:true});
    fs.copyFileSync(path.join(dir,"result/trial.json"),path.join(results,"trial.json"));
    fs.copyFileSync(path.join(dir,"result/report.html"),path.join(results,"index.html"));
    fs.writeFileSync(path.join(results,"answers.json"),JSON.stringify(audited,null,2)+"\n");
    summary.push({skill:study.slug,attempts:data.runs.length,matchedRepeats:stats.complete,rates:stats.rates,
      versusNoSkill:contrast(stats,"none"),versusNeutral:contrast(stats,"neutral")});
    console.log(JSON.stringify(summary.at(-1)));
  }
  fs.writeFileSync(path.join(out,"publish/summary.json"),JSON.stringify({
    protocolCommit:process.env.GITHUB_SHA || execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim(),
    run:process.env.GITHUB_RUN_ID || null, completedAt:new Date().toISOString(),summary},null,2)+"\n");
}
main().catch(err=>{console.error(err);process.exitCode=1;});
