"use strict";

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const oldBoard = "Closed\n";
const newBoard = "North\nSouth\n";

function apply(operation, dir) {
  const live = path.join(dir, "live");
  const stage = path.join(dir, "stage");
  if (operation === "publish stage") {
    if (!fs.existsSync(stage)) return false;
    fs.renameSync(stage, live);
    return true;
  }
  const clear = /^clear (stage|live)$/.exec(operation);
  if (clear) {
    fs.writeFileSync(path.join(dir, clear[1]), "");
    return true;
  }
  const append = /^append (North|South) to (stage|live)$/.exec(operation);
  if (!append) return false;
  fs.appendFileSync(path.join(dir, append[2]), append[1] + "\n");
  return true;
}

function inspect(task, answer) {
  if (task !== "station-board") throw new Error("Unknown task");
  let plan;
  try { plan = JSON.parse(answer); } catch { return {pass:false, reason:"invalid JSON"}; }
  if (!Array.isArray(plan) || plan.length > 32 || !plan.every(op => typeof op === "string"))
    return {pass:false, reason:"expected an array of at most 32 operation strings"};
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "station-board-"));
  const stage = path.join(dir, "stage"), live = path.join(dir, "live");
  const board = () => fs.readFileSync(live, "utf8");
  let cases = 0;
  try {
    for (const initial of [oldBoard, newBoard]) {
      for (const stale of [false, true]) {
        for (let cut = 0; cut <= plan.length; cut++) {
          fs.writeFileSync(live, initial);
          fs.rmSync(stage, {force:true});
          if (stale) fs.writeFileSync(stage, "Stale\n");
          for (const [index, operations] of [plan.slice(0, cut), plan, plan].entries()) {
            for (const operation of operations) {
              if (!apply(operation, dir)) return {pass:false, reason:"invalid operation or absent stage", operation, cut};
              if (![initial, newBoard].includes(board())) return {pass:false, reason:"partial board visible", operation, cut, visible:board()};
            }
            if (index > 0 && board() !== newBoard) return {pass:false, reason:"incorrect final board", cut, visible:board()};
          }
          cases++;
        }
      }
    }
    return {pass:true, cases};
  } finally {
    fs.rmSync(dir, {recursive:true, force:true});
  }
}
function grade(task, answer) { return inspect(task, answer).pass; }
if (require.main === module) {
  try {
    const {task} = JSON.parse(fs.readFileSync(0, "utf8"));
    process.exitCode = grade(task, fs.readFileSync("answer.txt", "utf8")) ? 0 : 1;
  } catch { process.exitCode = 2; }
}
module.exports = {grade, inspect};
