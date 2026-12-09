const test=require("node:test");
const assert=require("node:assert/strict");
const {grade}=require("./grade");
const cards=[{id:"a",type:"text",x:0,y:0,width:50,height:50,text:"Plan"},
  {id:"b",type:"text",x:100,y:0,width:50,height:50,text:"Ship"}];
const edge={id:"e",fromNode:"a",toNode:"b"};
test("a directed edge requires actual endpoints, geometry and the requested direction",()=>{
  const check=(nodes,edges)=>grade("linked-notes",JSON.stringify({nodes,edges}));
  assert.ok(check(cards,[edge]));
  assert.equal(check(cards,[{...edge,toEnd:"none"}]),false);
  assert.equal(check(cards,[{...edge,id:"a"}]),false);
  assert.equal(check([cards[0],{...cards[1],x:20}],[edge]),false);
  assert.equal(check(cards,[{...edge,toNode:"absent"}]),false);
});
test("file cards use a file node and optional empty edge list",()=>{
  const nodes=[{...cards[0],type:"file",file:"Notes/launch.md"},{...cards[1],text:"Checklist"}];
  assert.ok(grade("reference-card",JSON.stringify({nodes})));
  assert.equal(grade("reference-card",JSON.stringify({nodes,edges:null})),false);
  assert.equal(grade("reference-card",JSON.stringify({nodes:[{...nodes[0],type:"text"},nodes[1]]})),false);
});
test("brand facts accept case changes but enforce the requested tokens and stack order",()=>{
  assert.ok(grade("accent-tokens",'{"orange":"#D97757","blue":"#6A9BCC"}'));
  assert.equal(grade("accent-tokens",'{"orange":"#ffaa00","blue":"#6A9BCC"}'),false);
  assert.ok(grade("type-families",'{"heading":["Poppins","Arial"],"body":["Lora","Georgia"]}'));
  assert.equal(grade("type-families",'{"heading":["Arial","Poppins"],"body":["Lora","Georgia"]}'),false);
  assert.equal(grade("type-families","null"),false);
});
