const assert = require('node:assert/strict');
require('../engine.js');

let roll = .99999;
const events = [];
const game = new MergeEngine({random: () => roll, onEvent: event => events.push(event)});
function distribution(expected, edges) {
  const counts = [0, 0, 0, 0];
  for (let bin = 0; bin < 10000; bin++) {
    roll = (bin + .5) / 10000;
    const level = game.drawLevel();
    assert.ok(level >= 0 && level < 4);
    counts[level]++;
  }
  assert.deepEqual(counts, expected);
  for (const [sample, expectedLevel] of edges) {
    roll = sample;
    assert.equal(game.drawLevel(), expectedLevel, String(sample));
  }
  roll = .99999;
}
const locked = () => distribution([7500,2500,0,0], [[0,0],[.7499999,0],[.75,1],[.99999,1]]);
const unlocked = () => distribution([4000,3000,2000,1000], [[0,0],[.3999999,0],[.4,1],[.6999999,1],[.7,2],[.8999999,2],[.9,3],[.99999,3]]);
function drop(level, x) {
  assert.equal(game.current, level);
  assert.ok(game.drop(x));
  for (let frame = 0; frame < 230; frame++) game.update(1/120);
  assert.equal(events.filter(e => e.type==='drop').at(-1).level, level);
}
for (let round=0; round<3; round++) {
  game.reset();
  assert.deepEqual([game.current,game.next],[0,0]);
  locked();
  drop(0,32); drop(0,468);
  drop(1,250); drop(1,250);
  assert.equal(game.highestLevel,2);
  locked();
  drop(1,250); drop(1,250);
  assert.equal(game.highestLevel,3);
  assert.deepEqual([game.current,game.next],[1,1],'unlock preserves pending GLM');
  unlocked();
  drop(1,180);
  assert.equal(game.next,3);
  drop(1,375); drop(3,135);
}
console.log('PASS: 3 rounds, real Qwen unlock, 90000 bins, transition boundaries, scheduled previews, only four direct drops.');
