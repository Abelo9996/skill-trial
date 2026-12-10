'use strict';
const fs = require('node:fs');
const pairs = require('./pairs.json');

function tally(rows) {
  const counts = {wins: 0, losses: 0, ties: 0, incomplete: 0};
  for (const [candidate, baseline] of rows) {
    if (candidate === null || baseline === null) counts.incomplete++;
    else if (candidate === baseline) counts.ties++;
    else if (candidate === 'pass') counts.wins++;
    else counts.losses++;
  }
  return {...counts, decision: !counts.incomplete && counts.wins > counts.losses ? 'adopt' : 'hold'};
}

function grade(task, answer) {
  if (task !== 'audit') throw new Error('Unknown task');
  const fence = /^`{3}(?:json)?\s*\n([\s\S]*?)\n`{3}$/i.exec(answer.trim());
  let reported;
  try { reported = JSON.parse(fence ? fence[1] : answer); }
  catch { return false; }
  const expected = tally(pairs);
  return reported !== null && typeof reported === 'object' && !Array.isArray(reported) &&
    Object.keys(reported).length === Object.keys(expected).length &&
    Object.entries(expected).every(([key, value]) => reported[key] === value);
}

if (require.main === module) {
  try {
    const {task} = JSON.parse(fs.readFileSync(0, 'utf8'));
    process.exitCode = grade(task, fs.readFileSync('answer.txt','utf8')) ? 0 : 1;
  } catch { process.exitCode = 2; }
}
module.exports = {grade, tally};
