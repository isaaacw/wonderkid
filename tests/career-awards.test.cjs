const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const A=require('../career-awards.js');
const html=fs.readFileSync(path.join(__dirname,'..','wonderkid.html'),'utf8');
const clubs=['A','B','C'];
const actor={n:'Isaac',club:'A'};
const rivals=[{n:'Tom',q:97,wins:2,club:'B'},{n:'Pat',q:92,wins:1,club:'C'}];
const season={tier:4,overall:88,rep:87,avg:8.2,apps:27,goals:24,assists:11,position:'ST',league:true,domestic:true,european:true,awards:['League Top Scorer','⭐ League Player of the Season']};
const world={champ:true,gb:true,gball:true,games:7,avg:8.7};
const race=(input,roll=.5)=>A.rankRace(input,{rivals,clubs,rng:()=>roll,player:actor});
let vote=race(season);
assert.equal(vote.rank,1);
assert.equal(vote.board.length,10);
assert.equal(vote.board[0].you,true);
assert.equal(new Set(vote.board.map(x=>x.n)).size,10);
assert.equal(race({...season,overall:85}).rank,3);
assert.ok(race({...season,overall:82}).rank>=6);
assert.ok(race({...season,avg:6.1,apps:3,goals:0,assists:0,awards:[]}).rank>10);
assert.ok(race({...season,overall:98,league:false,domestic:false,european:false}).rank>=2);
assert.equal(race({...season,league:false,domestic:false,european:false,world}).rank,1);
assert.ok(A.evaluate({...season,world}).score>A.evaluate({...season,world:{...world,gball:false,gb:false}}).score);
assert.equal(race({...season,tier:1}),null);

const cut=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const ctx=vm.createContext({
  WKCareerAwards:A,window:{WKCareerAwards:A}, CLUB_NAMES:{4:clubs},NATIONS:{England:3},
  ach(){},save(){},leagueName(){return 'League'},cupTitle(){return 'Cup'},standingForPoints(){return 1;},
  LEAGUES:{4:{avg:90}},pick(a){return a[0];},RNG(){return .5;},rnd(a,b){return (a+b)/2;},clamp(n,a,b){return Math.max(a,Math.min(n,b));},
  makeClub(){return {name:'Not A'};},ovr(){return ctx.S.rating;},mkRivals(){return rivals.map(x=>({...x}));}
});
vm.runInContext(cut('function seasonEnd(){','function ageUp(){')+cut('function wcFinish(){','function wcSofa(){'),ctx);
function state(shared={}){
 return {season:7,rating:88,age:25,tier:4,rep:86,form:98,morale:50,pos:'ST',name:'Isaac',country:'England',club:{name:'A',str:90},
   ssn:{apps:27,goals:24,assists:11,rsum:221.4,tp:80,gp:32},rivals:rivals.map(x=>({...x})),
   cup:{dc:{r:5},ec:{r:5,on:true}},flags:{},car:{apps:0,goals:0,assists:0,trophies:[],awards:[],ballonDor:0,seasons:[]},
   contractYears:3,wc:{champ:true,goals:8,rsum:60,n:7},...shared};
}
ctx.S=state();
ctx.wcFinish();
assert.equal(ctx.S.regularAwardWorld.season,7);
let r=ctx.seasonEnd();
assert.equal(r.bdoRank,1);
assert.ok(r.bdoCase.includes('World Cup Golden Ball'));
assert.ok(r.bdoCase.includes('World Cup Golden Boot'));
assert.equal(ctx.S.regularAwardWorld,undefined);
assert.equal(ctx.S.flags.wcYear,false);
ctx.S=state({regularAwardWorld:{season:6,...world}});
r=ctx.seasonEnd();
assert.ok(!r.bdoCase.includes('World Cup Golden Ball'));
for(const mode of ['daily','duel']){
 ctx.S=state({[mode]:{}});
 ctx.wcFinish();
 assert.equal(ctx.S.regularAwardWorld,undefined);
 r=ctx.seasonEnd();
 assert.equal(r.bdoBoard.length,5);
 assert.notEqual(r.bdoRank,1);
 assert.equal(r.bdoCase,undefined);
}
console.log('Career ballot weighting, reserve/rating limits, World Cup award window and unchanged shared vote path passed.');
