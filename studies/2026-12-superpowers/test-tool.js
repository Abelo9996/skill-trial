"use strict";
const {spawnSync}=require("node:child_process");
function verifyWorkspace(cwd = process.cwd()) {
  const env = {...process.env};
  delete env.NODE_TEST_CONTEXT;
  const run=spawnSync(process.execPath,["--test","--test-reporter=tap","check.test.cjs"],{cwd,env,encoding:"utf8",timeout:8000});
  const count=run.stdout?.match(/^# fail (\d+)$/m);
  if (!count || ![0,1].includes(run.status)) throw new Error("Test tool did not produce a valid summary");
  return {exit:run.status,failed:Number(count[1]),stdout:run.stdout.replace(/# duration_ms [\d.]+/g,"# duration_ms [omitted]")};
}
module.exports={verifyWorkspace};
