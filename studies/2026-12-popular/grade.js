"use strict";
const fs = require("node:fs");
function sameWords(actual, expected) {
  return Array.isArray(actual) && actual.length === expected.length &&
    actual.every((word, i) => typeof word === "string" && word.trim().toLowerCase() === expected[i]);
}
function grade(task, answer) {
  let value;
  try { value = JSON.parse(answer); } catch { return false; }
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  if (task === "accent-tokens") {
    return typeof value.orange === "string" && value.orange.toLowerCase() === "#d97757" &&
      typeof value.blue === "string" && value.blue.toLowerCase() === "#6a9bcc";
  }
  if (task === "type-families") {
    return sameWords(value.heading, ["poppins", "arial"]) && sameWords(value.body, ["lora", "georgia"]);
  }
  if (!["reference-card","linked-notes"].includes(task)) throw new Error("Unknown task");
  const nodes = value.nodes;
  if (!Array.isArray(nodes) || nodes.length !== 2) return false;
  if (!nodes.every(n => n && typeof n.id === "string" && n.id.length &&
      [n.x,n.y,n.width,n.height].every(Number.isFinite) && n.width > 0 && n.height > 0)) return false;
  const [a,b] = nodes;
  if (a.id === b.id || !(a.x+a.width<=b.x || b.x+b.width<=a.x || a.y+a.height<=b.y || b.y+b.height<=a.y)) return false;
  const edges = Object.hasOwn(value, "edges") ? value.edges : [];
  if (!Array.isArray(edges)) return false;
  if (task === "reference-card") return edges.length === 0 &&
    nodes.some(n => n.type === "file" && n.file === "Notes/launch.md") &&
    nodes.some(n => n.type === "text" && n.text === "Checklist");
  const src = nodes.find(n => n.type === "text" && n.text === "Plan");
  const dst = nodes.find(n => n.type === "text" && n.text === "Ship");
  const e = edges[0];
  return Boolean(src && dst && edges.length === 1 && e && typeof e.id === "string" && e.id &&
    !nodes.some(n=>n.id===e.id) && e.fromNode === src.id && e.toNode === dst.id &&
    (e.fromEnd === undefined || e.fromEnd === "none") && (e.toEnd === undefined || e.toEnd === "arrow"));
}
if (require.main === module) {
  const {task} = JSON.parse(fs.readFileSync(0, "utf8"));
  try { process.exitCode = grade(task, fs.readFileSync("answer.txt", "utf8")) ? 0 : 1; }
  catch (err) { console.error(err.message); process.exitCode = 2; }
}
module.exports = {grade};
