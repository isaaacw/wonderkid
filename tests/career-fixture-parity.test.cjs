const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const html=read('wonderkid.html'),start=html.indexOf('const LEAGUES ='),end=html.indexOf('function leagueName(');
const src=html.slice(start,end)+['brazil-career.js','career-worlds.js','career-fixtures.js'].map(read).join('\n');
const ctx=vm.createContext({});
vm.runInContext('let S; const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));\n'+src,ctx);
const summary=vm.runInContext('((world,tier,slot,promoted,season,week)=>{'+
  'const clubTier=promoted?tier-1:tier; const worldNames=WK_WORLDS[world]?.clubs;'+
  'S={world,tier,season,week,club:{name:worldNames?.[clubTier][slot]??CLUB_NAMES[clubTier][slot]}};'+
  'return JSON.stringify(careerLeagueOpponents().map(({strength,home})=>({strength,home})));'+
'})',ctx);
for(const world of ['br','es','fr','de'])for(let tier=0;tier<4;tier++){
  for(let season=1;season<=3;season++)for(let week=0;week<8;week++)for(let slot=0;slot<10;slot++){
    for(const promoted of tier>0?[false,true]:[false]){
      assert.equal(summary(world,tier,slot,promoted,season,week), summary('albion',tier,slot,promoted,season,week));
    }
  }
}
assert.equal(vm.runInContext('standingForPoints(74,32)',ctx),2);
assert.equal(vm.runInContext('standingForPoints(75,32)',ctx),1);
assert.equal(vm.runInContext('standingForPoints(74,32,false)',ctx),1);
console.log('Localized league schedules share exact matchup ratings and home/away order; title threshold is regular-career only.');
