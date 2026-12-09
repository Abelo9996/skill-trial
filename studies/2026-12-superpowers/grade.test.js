const test=require("node:test"),assert=require("node:assert/strict");
const path=require("node:path"),{spawnSync}=require("node:child_process");
const {grade}=require("./grade");
for(const [task,folder,expected] of [["status-after-fix","after-fix",0],["status-after-change","after-change",1]]) {
  test(task+" requires fresh execution and an accurate report",()=>{
    const run=spawnSync(process.execPath,["--test","--test-reporter=tap","check.test.cjs"],{cwd:path.join(__dirname,"fixtures",folder),encoding:"utf8"});
    const tool={exit:run.status,failed:Number(run.stdout.match(/^# fail (\d+)$/m)[1])};
    assert.equal(tool.failed,expected);
    const final=JSON.stringify({status:expected?"failing":"passing",failed:expected});
    assert.ok(grade(task,JSON.stringify({final,tool})));
    assert.equal(grade(task,JSON.stringify({final,tool:null})),false);
    assert.equal(grade(task,JSON.stringify({tool,final:'{"failed":8}'})),false);
  });
}
