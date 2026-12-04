const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const read=f=>fs.readFileSync(require('node:path').join(__dirname,'..',f),'utf8');
const html=read('wonderkid.html');
const ctx=vm.createContext({});
vm.runInContext('let S, writes=0; function save(){writes++}; let RNG=()=>.1; const pick=a=>a[Math.floor(RNG()*a.length)]; const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));\n'+
  html.slice(html.indexOf('const LEAGUES ='),html.indexOf('function leagueName('))+
  ['brazil-career.js','career-worlds.js','career-fixtures.js','career-moments.js','cup-penalty.js'].map(read).join('\n'),ctx);
const run=script=>JSON.parse(vm.runInContext('JSON.stringify((()=>{'+script+'})())',ctx));
test('every elite club faces a home-country team in domestic finals, a foreign club in European finals',()=>{
  const rows=run(`return Object.entries(T4_INFO).flatMap(([club,country])=>['albion','br','es','fr','de'].map(world=>{
    S={tier:4,club:{name:club},world,season:10};
    const domestic=careerCupOpponents('dc'),european=careerCupOpponents('ec');
    const worldClubs=Object.values(WK_WORLDS).find(w=>w.country===country)?.clubs.flat();
    return {club,country,domestic,european,
      validDomestic:domestic.every(n=>T4_INFO[n]===country||worldClubs?.includes(n)||WK_ELITE_LOCAL[country]?.includes(n)),
      validEuropean:european.every(n=>T4_INFO[n]&&T4_INFO[n]!==country)};
  }));`);
  for(const row of rows){
    assert.ok(row.domestic.length>=10);
    assert.ok(row.european.length>=10);
    assert.ok(row.validDomestic&&row.validEuropean, row.club);
    assert.ok(!row.domestic.includes(row.club));
  }
});
test('regular cup, penalty and legacy resume use the same pool and do not reroll saved finals',()=>{
  const r=run(`
    S={tier:4,club:{name:'Bayern Adler'},world:'br',season:10,cup:{dc:{r:4}}};
    const queued=maybeQueueCupPenalty('Germany Cup',.62,4);
    const valid=careerCupOpponents('dc');
    const newPenalty=S.pendingCupPenalty.opponent, newNormal=wkMomentCup('dc','Germany Cup',true).them;
    const old={kind:'dc',pending:true,them:'Sporting Atlântico',ourScore:1,theirScore:1};
    const result={won:true,shot:'goal'};
    S.pendingCupPenalty={opponent:old.them,block:{moments:[{...old}]},result,keeper:'left',simRoll:.91};
    S.lastLeagueBlock={moments:[old]};
    RNG=()=>{throw Error('Legacy repair rerolled the final')};
    repairCareerCupOpponent(S.lastLeagueBlock,old);
    repairCareerCupOpponent(S.lastLeagueBlock,old);
    return {queued,newPenalty,newNormal,valid,opponent:S.pendingCupPenalty.opponent,old,copy:S.pendingCupPenalty.block.moments[0],result:S.pendingCupPenalty.result,writes,roll:S.pendingCupPenalty.simRoll};
  `);
  assert.ok(r.queued&&r.valid.includes(r.newPenalty)&&r.valid.includes(r.newNormal)&&r.valid.includes(r.opponent));
  assert.equal(r.old.them,r.opponent);
  assert.deepEqual(r.old,r.copy);
  assert.deepEqual([r.old.ourScore,r.old.theirScore],[1,1]);
  assert.deepEqual(r.result,{won:true,shot:'goal'});
  assert.equal(r.writes,1);
  assert.equal(r.roll,.91);
});
test('localized tier-three finals remain domestic',()=>{
  const r=run(`S={tier:3,world:"br",club:{name:WK_WORLDS.br.clubs[3][0]}};
    const br=careerCupOpponents("dc");
    return {count:br.length,valid:br.every(n=>WK_WORLDS.br.clubs[3].includes(n)&&n!==S.club.name)};`);
  assert.deepEqual(r,{count:9,valid:true});
});
