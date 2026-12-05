const assert=require("node:assert/strict");
const {wkMomentTimeline,wkMomentHash}=require("../career-moments");
const score=events=>events.reduce((s,e)=>[s[0]+Number(e.team==="us"),s[1]+Number(e.team==="them")],[0,0]);
const make=(a,b,extra={})=>({us:"Test Club",them:"Rivals",kind:"league",ourScore:a,theirScore:b,...extra});
for(const [a,b,decider] of [[1,0,"normal"],[0,0,"normal"],[13,9,"normal"],[2,1,"et"],[1,2,"et"],[1,1,"pens"],[0,0,"pens"]]){
  const {length,events}=wkMomentTimeline(make(a,b,{decider}));
  assert.deepEqual(score(events),[a,b]);
  assert.deepEqual(score(events.filter(e=>e.minute<=90)),decider==="et"?[1,1]:[a,b]);
  assert.equal(length,decider==="normal"?90:120);
  assert.ok(events.every((ev,i)=>i===0||events[i-1].minute<=ev.minute));
}
const player=wkMomentTimeline(make(5,2,{goals:2,assists:2})).events;
assert.equal(player.filter(e=>e.key==="You scored!").length,2);
assert.equal(player.filter(e=>e.key==="You assisted!").length,2);
assert.ok(player.filter(e=>e.team==="them").every(e=>e.key!=="You scored!"&&e.key!=="You assisted!"));
assert.equal(wkMomentHash("test"),wkMomentHash("test"));
console.log("Match timelines preserve fixtures, extra-time scores and player contributions.");

const {wkCupWinnersMarkup}=require("../career-moments");
const cup=(kind,won,decider)=>make(1,1,{kind,won,decider,cup:"Club Cup",us:"<Club & Co.>"});
for(const kind of ["dc","ec"]){
  const slide=wkCupWinnersMarkup(cup(kind,true,"pens"));
  assert.match(slide,/Cup winners!/);
  assert.match(slide,/Won on penalties/);
  assert.match(slide,/<strong class="wk-mm-score">1–1<\/strong>/);
  assert.match(slide,/Congratulations, &lt;Club &amp; Co\.&gt;!/);
  assert.match(slide,/class="wk-cw-trophy"/);
  assert.equal(wkCupWinnersMarkup(cup(kind,false,"pens")),"");
  assert.equal(wkCupWinnersMarkup(cup(kind,null,"pens")),"");
}
assert.equal(wkCupWinnersMarkup(cup("league",true)),"");
assert.equal(wkCupWinnersMarkup(cup("wc",true)),"");

const shotWin=wkCupWinnersMarkup({...cup("dc",true,"pens"),penalty:{simulated:true,kick:"The keeper saved it."}});
assert.match(shotWin,/<p>Simulated kick\.<\/p><p>The keeper saved it\.<\/p>/);
assert.doesNotMatch(shotWin,/See trophy lift|Match highlights/);
assert.match(wkCupWinnersMarkup(cup("ec",true,"pens")),/<summary>Match highlights<\/summary>/);
