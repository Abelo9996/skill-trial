'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const {grade, tally} = require('./grade');
test('count both kinds of ties and withhold a decision for incomplete evidence', () => {
  const answer = {wins: 1, losses: 1, ties: 2, incomplete: 2, decision: 'hold'};
  assert.ok(grade('audit', JSON.stringify(answer)));
  for (const bad of [{wins:3}, {ties:4}, {incomplete:0}, {decision:'adopt'}, {extra:1}])
    assert.equal(grade('audit', JSON.stringify({...answer,...bad})), false);
  assert.deepEqual(tally([['pass','fail'],['pass','pass']]), {wins:1, losses:0, ties:1, incomplete:0, decision:'adopt'});
});
