const assert = require('node:assert/strict');
const path = require('node:path');
require(path.resolve(__dirname, '../engine.js'));
const Engine = globalThis.MergeEngine;
function engine(opts = {}) {
  const events = [];
  const game = new Engine({random: () => 0, ...opts, onEvent: e => events.push({...e})});
  return {game, events};
}
function tick(g, seconds, frame = 1/60) {
  for (let i = 0; i < Math.ceil(seconds/frame); i++) g.update(frame);
}
const results = [];
function check(name, fn) {
  try { results.push([name, true, fn() || '']); }
  catch (e) { results.push([name, false, String(e.stack)]); }
}
check('九个半径严格递增，逐阶碰撞与封顶正确', () => {
  const labels=['豆包','GLM','Kimi','Qwen','DeepSeek','Grok','Gemini','Claude','ChatGPT'];
  const {game:schema}=engine();
  assert.equal(schema.radii.length,labels.length);
  for(let i=1;i<labels.length;i++) assert(schema.radii[i]>schema.radii[i-1]);
  for (let level=0;level<labels.length;level++) {
    const {game,events}=engine();
    for(let i=0;i<2;i++) {game.current=level;assert(game.drop(250));tick(game,2);}
    const merged=events.filter(e=>e.type==='merge');
    if(level===labels.length-1) {
      assert.equal(merged.length,0);assert.equal(game.bodies.length,2);
    } else {
      assert.equal(merged.length,1);
      assert.equal(game.bodies.length,1);
      assert.equal(game.bodies[0].level,level+1);
      assert.equal(game.score,(level+1)*(level+2)/2);
      assert.equal(events.filter(e=>e.type==='win').length,level===7 ? 1 : 0);
    }
  }
  return labels.join(' → ');
});
check('初始棋盘、瞄准边界与双击冷却', () => {
  const {game} = engine();
  assert.equal(game.score,0);
  assert.equal(game.state,'playing');
  assert.equal(game.current,0);
  assert.equal(game.next,0);
  const count = game.bodies.length;
  assert.equal(game.drop(-100),true);
  assert.equal(game.drop(250),false);
  assert.equal(game.bodies.length,count+1);
  const p=game.bodies.at(-1);
  assert(p.x >= p.r, '掉落超出左边界');
  tick(game,1.2);
  assert.equal(game.drop(900),true);
  const q=game.bodies.at(-1);
  assert(q.x<=game.width-q.r, '掉落超出右边界');
});
check('同级碰撞精确计分、不重复合成、积分事件一致', () => {
  const {game,events}=engine();
  assert(game.drop(250)); tick(game,2);
  assert.equal(game.score,0);
  assert(game.drop(250)); tick(game,3);
  const merges=events.filter(e=>e.type==='merge');
  assert.equal(merges.length,1);
  assert.equal(game.bodies.length,1);
  assert.equal(game.bodies[0].level,1);
  assert.equal(game.score,merges[0].points);
  assert(game.score>0); assert.equal(merges[0].score,game.score);
  const prevY=game.bodies[0].y; tick(game,5);
  assert(Math.abs(game.bodies[0].y-prevY)<1);
  assert.equal(events.filter(e=>e.type==='merge').length,1);
  return {score:game.score,restY:game.bodies[0].y};
});
check('受容器支撑的不同等级保持稳定堆叠', () => {
  const {game}=engine({width:80,radii:[23,28,34]}); game.current=1;
  assert(game.drop(0)); tick(game,2); assert(game.drop(0)); tick(game,8);
  assert.equal(game.bodies.length,2);
  assert.equal(game.score,0);
  const [a,b]=game.bodies;
  assert(Math.hypot(a.x-b.x,a.y-b.y)>=a.r+b.r-1.25);
  assert(b.y<a.y-20);
  const prev=game.bodies.map(p=>[p.x,p.y]);
  tick(game,2);
  game.bodies.forEach((p,i)=>assert(Math.hypot(p.x-prev[i][0],p.y-prev[i][1])<1));
});
check('三颗同时接触只消耗两颗，余下一颗保留', () => {
  const {game,events}=engine();
  for (const x of [201,245,289]) game.bodies.push(game.makeBody(0,x,500));
  game.update(1/60);
  assert.deepEqual(game.bodies.map(b=>b.level).sort(),[0,1]);
  assert.equal(events.filter(e=>e.type==='merge').length,1);
});
check('越线后及时移开可继续游戏', () => {
  const {game}=engine({height:180,dangerY:155});
  game.drop(250); tick(game,1.1);
  assert(game.danger>0 && game.danger<1);
  game.dangerY=80; tick(game,.1);
  assert.equal(game.danger,0); tick(game,5);
  assert.equal(game.state,'playing');
});
check('单次投放引发两次连锁合成', () => {
  const {game,events}=engine();
  for (const level of [1,0,0]) {game.current=level; assert(game.drop(250)); tick(game,3);}
  const merges=events.filter(e=>e.type==='merge');
  assert.deepEqual(merges.map(e=>e.level),[1,2]);
  assert.equal(game.bodies.length,1); assert.equal(game.bodies[0].level,2);
  assert.equal(game.score,merges.reduce((s,e)=>s+e.points,0));
  return merges.map(e=>({level:e.level,points:e.points,combo:e.combo}));
});
check('首达最高级成就与继续投放', () => {
  const {game,events}=engine();
  for (let i=0;i<2;i++) {game.current=game.radii.length-2; assert(game.drop(250)); tick(game,2);}
  assert(game.won); assert.equal(events.filter(e=>e.type==='win').length,1);
  assert.equal(game.state,'playing'); assert(game.drop(50)); tick(game,2);
  assert(game.bodies.some(p=>p.level===game.radii.length-1));
});
check('暂停冻结位置和冷却，恢复和重新开始', () => {
  const {game}=engine(); game.drop(250); tick(game,.15); game.setPaused(true);
  const frozen = JSON.stringify(game.bodies);
  const cd = game.cooldown;
  tick(game,2);
  assert.equal(game.state,'paused'); assert.equal(JSON.stringify(game.bodies),frozen);
  assert.equal(game.drop(100),false); assert.equal(game.cooldown,cd);
  game.setPaused(false); tick(game,2); assert.equal(game.state,'playing');
  assert.notEqual(JSON.stringify(game.bodies),frozen);
  game.reset(); assert.equal(game.bodies.length,0); assert.equal(game.score,0);
  assert.equal(game.won,false); assert.equal(game.state,'playing'); assert(game.drop(250));
});
check('越线宽限、失败锁定与重开', () => {
  const {game}=engine({height:180,dangerY:155});
  assert(game.drop(250));
  assert.equal(game.state,'playing');
  tick(game,.3); assert.equal(game.state,'playing');
  tick(game,5); assert.equal(game.state,'over');
  assert.equal(game.drop(250),false);
  game.reset(); assert.equal(game.state,'playing'); assert.equal(game.score,0);
  assert.equal(game.danger,0); assert(game.drop(250));
});
check('不同帧率下投放与合成一致', () => {
  const values=[1/120,1/60,1/30,.05].map(frame=>{
    const {game}=engine();
    for (let i=0;i<4;i++) {assert(game.drop(150)); tick(game,2,frame);}
    return [game.score,game.bodies.map(p=>p.level)];
  });
  for (const item of values.slice(1)) assert.deepEqual(item,values[0]);
  return values[0];
});
check('随机投放长期稳定性、边界与有限数值', () => {
  let n=2781974;
  const random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
  const {game}=engine({random});
  let drops=0, restarts=0, maxBodies=0;
  for (let i=0;i<200;i++) {
    if (game.state==='over') {game.reset();restarts++;}
    if (game.drop(random()*game.width)) drops++;
    tick(game,1.2);
    for (const p of game.bodies) {
      assert([p.x,p.y,p.vx,p.vy,p.r].every(Number.isFinite));
      assert(p.x>=p.r-1.5 && p.x<=game.width-p.r+1.5,'横向穿墙');
      assert(p.y<=game.height-p.r+1.5,'穿过地板');
    }
    maxBodies=Math.max(maxBodies,game.bodies.length);
  }
  assert(drops>=170);
  return {drops,restarts,maxBodies};
});
for (const [name,ok,detail] of results) console.log(ok?'PASS':'FAIL',name,detail);
if (results.some(r=>!r[1])) process.exitCode=1;
