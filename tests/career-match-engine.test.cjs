const fs = require('node:fs');
const vm = require('node:vm');
const a = require('node:assert/strict');
const engine = vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname, '..', 'career-match-engine.js'), 'utf8')+';simulateCareerFixtures');
const mk = seed => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2**32);
const opp = (strength=65) => Array.from({length:4},(_,i)=>({name:'Opponent '+i,strength,home:i%2===0}));
const contribution = [{goals:2,assists:1,rating:8.6}, null, {goals:0,assists:1,rating:6.9}];
let rng=mk(17), draws=0;
const recorded = engine({opponents:opp(),expectedPoints:.5,playerGames:contribution,rng(){draws++;return rng();}});
a.equal(draws,4); a.equal(recorded.length,4);
a.equal(recorded[0].opponent,'Opponent 0');a.equal(recorded[1].home,false);
a.equal(recorded[1].player,null);a.equal(recorded[3].player,null);
for (const m of recorded) a.ok(m.for >= (m.player?.goals||0)+(m.player?.assists||0));
a.equal(JSON.stringify(recorded),JSON.stringify(engine({opponents:opp(),expectedPoints:.5,playerGames:contribution,rng:mk(17)})));
function pointsMatches(fixtures){return fixtures.reduce((p,m)=>p+(m.for>m.against?3:m.for===m.against?1:0),0);}
const star=[{goals:1,assists:0,rating:8}, {goals:0,assists:0,rating:7.8},{goals:1,assists:0,rating:7.8},{goals:0,assists:0,rating:7.4}];
const stopper=Array.from({length:4},()=>({goals:0,assists:0,rating:8.0}));
function sample(playerGames,strength=65,baseline=.5){
 const rng=mk(234123); let pts=0, top3=0;
 for(let i=0;i<1000;i++){
  let season=0;
  for(let m=0;m<8;m++) season+=pointsMatches(engine({opponents:opp(strength),expectedPoints:baseline,playerGames,rng}));
  pts+=season;
  if(Math.max(1,Math.round(10.5-(season/32-1.35)*11))<=3)top3++;
 }
 return {ppg:pts/32000,top3:top3/1000};
}
const neutral=sample([]), starRun=sample(star), stopperRun=sample(stopper), weak=sample([],56), strong=sample([],75);
a.ok(starRun.ppg > neutral.ppg+.4);a.ok(starRun.top3>.6 && starRun.top3<.99);
a.ok(stopperRun.ppg > neutral.ppg+.25);a.ok(weak.ppg > strong.ppg+.35);
a.ok(neutral.ppg > 1.5 && neutral.ppg < 1.8);
console.log({neutral,starRun,stopperRun,weak,strong, weakerStar:sample(star,65,.42)});
