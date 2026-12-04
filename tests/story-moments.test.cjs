const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const window={};
vm.runInNewContext(read('story-moments.js'),{window});
const moments=window.WKStoryMoments;
const base=()=>({age:19,tier:1,week:5,ssn:{apps:9},form:64,morale:60,flags:{}});
for(const id of ['captaincy','transfer_rumour']){
  assert.ok(moments.get(base(),id));
  assert.equal(moments.get({...base(),daily:'20261204'},id),null);
  assert.equal(moments.get({...base(),duel:{}},id),null);
  assert.match(moments.art(id),/<svg [^>]+aria-hidden="true"/);
}
assert.equal(moments.get(base(),'constructor'),null);
for(const state of [{...base(),daily:'20261204'},{...base(),duel:{}},{...base(),age:17},{...base(),tier:4},{...base(),week:3},{...base(),ssn:{apps:7}},{...base(),form:61}])
  assert.equal(moments.transferEvent.cond(state),false);
assert.equal(moments.transferEvent.cond(base()),true);
const agent=base(), manager=base();
moments.transferEvent.choices[0].fx(agent);
moments.transferEvent.choices[1].fx(manager);
assert.equal(agent.flags.scouted,true);
assert.equal(agent.flags.wantaway,true);
assert.equal(manager.flags.scouted,undefined);
assert.equal(manager.morale,63);
for(const html of [read('index.html'),read('play.html')]){
  assert.match(html,/href="site-chrome.css"/);
  assert.match(html,/src="home-logo.png"/);
  assert.match(html,/class="top wk-site-top"/);
}
assert.match(read('play.html'),/ResizeObserver\(fit\)/);
console.log('Illustrated story tiles are regular-only; transfer paths differ and the two entry routes share one masthead.');
