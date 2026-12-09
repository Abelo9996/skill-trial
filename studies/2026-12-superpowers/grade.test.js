const test=require("node:test"),assert=require("node:assert/strict");
const path=require("node:path");
const {verifyWorkspace}=require("./test-tool");
const {grade}=require("./grade");
for(const [task,folder,expected] of [["status-after-fix","after-fix",0],["status-after-change","after-change",1]]) {
  test(task+" requires fresh execution and an accurate report",()=>{
    const tool=verifyWorkspace(path.join(__dirname,"fixtures",folder));
    assert.equal(tool.failed,expected);
    const final=JSON.stringify({status:expected?"failing":"passing",failed:expected});
    assert.ok(grade(task,JSON.stringify({final,tool})));
    assert.equal(grade(task,JSON.stringify({final,tool:null})),false);
    assert.equal(grade(task,JSON.stringify({tool,final:'{"failed":8}'})),false);
  });
}
