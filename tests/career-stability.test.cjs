const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const html=read('wonderkid.html');
const cut=(start,end)=>html.slice(html.indexOf(start),html.indexOf(end,html.indexOf(start)));
const copy=value=>JSON.parse(JSON.stringify(value));

test('regular career resumes checkpoints instead of simulating unseen matches',()=>{
  const route=new Function('S',cut('function resumeRegularCareer(){','function continueLeagueReport(){')+`
    const window={};let action;
    function load(){return true}function screenStart(){action='menu'}function save(){}
    function retire(){action='retire'}function forceRetire(){action='forced'}
    function renderReview(){action='review'}function showCeremony(){action='ceremony'}
    function showScout(){action='scout'}function showRegularLeagueBlock(){action='report'}
    function resumeRegularWorldCup(){action='world'}function showRegularWelcome(){action='welcome'}
    function afterMove(){action='afterMove'}function showRegularTransfer(){action='transfer'}
    function wcSofa(){action='sofa'}function renderWorldSummary(){action='worldReview'}
    function preSeason(){action='training'}function showRegularChoice(){action='choice'}
    function go(){action='play'}resumeRegularCareer();return action;`);
  const base={season:3,week:0,checkpointVersion:1};
  for(const [phase,extra,expected] of [
    ['welcome',{},'welcome'],['afterMove',{},'afterMove'],['afterMove',{transferNews:{}},'transfer'],
    ['worldSofa',{},'sofa'],['worldReview',{worldReview:{}},'worldReview'],
    ['training',{},'training'],['choiceResult',{choiceResult:{}},'choice'],
    ['week',{},'play'],['week',{wc:{out:true,n:6}},'world'],
    ['leagueReport',{lastLeagueBlock:{fixtures:[]}},'report'],
    ['seasonReview',{regularReview:{season:3,result:{}}},'review'],
    ['scouting',{scoutIndex:0,regularReview:{season:3,result:{offers:[{}]}}},'scout'],
    ['ceremony',{regularReview:{season:3,result:{bdoBoard:[]}}},'ceremony'],
    ['forcedRetirement',{regularReview:{season:3,result:{}}},'forced'],
    ['seasonReview',{retirement:{}},'retire']
  ])assert.equal(route({...base,phase,...extra}),expected,phase);
  assert.equal(route({season:1,week:0,phase:'week'}),'welcome');
});

test('terminal World Cup states cannot simulate another match and resume to a conclusion',()=>{
  const run=new Function('S',cut('function wcPlayMatch(){','function wcFinish(){')+
    cut('function resumeRegularWorldCup(){','function renderWorldMatch(m){')+`
    let action;function wcSummary(){action='summary'}function renderWorldMatch(){action='lastMatch'}
    function showWorldFinalMoment(){action='final'}function renderWorldIntro(){action='intro'}function card(){action='next'}
    // No simulation dependencies are supplied: reaching a roll would throw.
    const rejected=wcPlayMatch();wcMatch();const direct=action;
    resumeRegularWorldCup();return {rejected,direct,resume:action};`);
  for(const w of [{out:true,n:3},{out:true,n:6},{champ:true,n:7},{n:7}]){
    assert.deepEqual(run({wc:w}),{rejected:null,direct:'summary',resume:'summary'});
    assert.deepEqual(run({wc:{...w,lastMatch:{}}}),{rejected:null,direct:'summary',resume:'lastMatch'});
  }
  assert.deepEqual(run({wc:{n:7,champ:true,finalMoment:{}}}),{rejected:null,direct:'final',resume:'final'});
});

test('penalty result is saved once and remains consistent after JSON reload',()=>{
  const run=new Function('shot','shootoutWin','reload',read('cup-penalty.js')+read('match-panel.js')+`
    const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
    const m={kind:'dc',pending:true,them:'Opponent',ourScore:1,theirScore:1};
    const block={fixtures:[{opponent:'League club',for:2,against:0}],cupNotes:[],moments:[m]};
    let S={club:{name:'Our club'},cup:{dc:{r:4}},fan:50,phase:'leagueReport',lastLeagueBlock:block,
      pendingCupPenalty:{format:'shootout',cup:'Domestic Cup',opponent:'Opponent',shootoutWin,block}};
    let writes=0;function save(){writes++}function showRegularLeagueBlock(){}function renderMatchBlock(){}
    const first=settleCupPenalty(shot), second=settleCupPenalty('goal');
    if(reload)S=JSON.parse(JSON.stringify(S));
    const display=cupPenaltyFinal(S.pendingCupPenalty);
    continueCupPenalty(false);continueCupPenalty(false);
    const final=S.lastLeagueBlock.moments[0];
    return {first,second,display,final,notes:S.lastLeagueBlock.cupNotes,fan:S.fan,round:S.cup.dc.r,index:S.lastLeagueBlock.momentIndex,writes,
      panel:matchDetailsPanel(S.lastLeagueBlock.fixtures,[final])};`);
  for(const reload of [false,true])for(const [shot,sw,won] of [['goal',false,true],['saved',true,true],['saved',false,false]]){
    const r=run(shot,sw,reload);
    assert.deepEqual(r.first,r.second);assert.deepEqual(r.display,r.final);assert.equal(r.final.won,won);
    assert.equal(r.notes.length,1);assert.equal(r.index,1);assert.equal(r.writes,2);
    assert.equal(r.round,won?5:4);assert.equal(r.fan,shot==='goal'?53:50);
    assert.match(r.panel,/Domestic Cup · Final/);assert.match(r.panel,/On penalties/);
    assert.match(r.panel,won?/data-result="win">Win/:/data-result="loss">Loss/);
  }
});

test('cup rounds add no league points or simulation draws, and shared modes retain the old path',()=>{
  const run=new Function('regular','week','dcRound','ecRound',cut('function simulateCupRounds(','function seasonEnd(){')+
    read('career-moments.js')+`
    const S={tier:4,season:10,week,club:{name:'Our club',str:90},cup:{dc:{r:dcRound,out:false},ec:{on:true,r:ecRound,out:false}}};
    const LEAGUES={4:{avg:90}},clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
    const clubs=Array.from({length:12},(_,i)=>'Opponent '+i);
    function careerCupOpponents(){return clubs}function cupTitle(){return 'Domestic Cup'}function maybeQueueCupPenalty(){return false}
    let draws=0;function RNG(){draws++;return .01}
    const moments=regular?[]:null, rounds=[];
    const notes=simulateCupRounds(8,4,moments,rounds);
    return {moments,rounds,notes,draws};`);
  const regular=run(true,6,4,3), shared=run(false,6,4,3);
  assert.equal(regular.draws,shared.draws);assert.deepEqual(regular.notes,shared.notes);
  assert.equal(regular.moments.length,1);assert.equal(regular.rounds.length,1);assert.equal(shared.rounds.length,0);
  assert.equal(regular.moments[0].kind,'dc');assert.equal(regular.rounds[0].kind,'ec');
  assert.equal(regular.moments[0].won,true);assert.equal(regular.rounds[0].won,true);
});

test('Hall of Fame failure preserves a career and retry is idempotent',()=>{
  const exercise=new Function(cut('function hofAll(){','function retirementHallLabel(')+cut('function completeRegularRetirement(','function retirementHall(button)')+`
    const REGULAR_SAVE_KEY='wonderkid_save',data={};let fail='wk_hof',failRemove=false;
    const localStorage={getItem:k=>data[k]??null,setItem(k,v){if(k===fail)throw Error('quota');data[k]=v;},removeItem(k){if(failRemove)throw Error('storage');delete data[k];}};
    const run={name:'Player',retirement:{entry:{id:'run-1',n:'Player'}}};data[REGULAR_SAVE_KEY]=JSON.stringify(run);
    const first=completeRegularRetirement(run),saved=JSON.parse(data[REGULAR_SAVE_KEY]);
    fail=null;failRemove=true;const second=completeRegularRetirement(saved);
    failRemove=false;const third=completeRegularRetirement(saved);
    return {first,second,third,saved,rows:hofAll(),deleted:!data[REGULAR_SAVE_KEY]};`);
  const r=exercise();assert.equal(r.first,false);assert.equal(r.second,false);assert.equal(r.third,true);
  assert.equal(r.saved.retirement.entry.id,'run-1');assert.equal(r.rows.length,1);assert.equal(r.deleted,true);
});
