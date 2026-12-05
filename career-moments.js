/* Presentation and saved reveal data for regular Career only. No simulation RNG here. */
// Keep the original text in the DOM so WKLocale can also retranslate it
// when the player switches language while this match card is open.
const wkMomentText=(key, vars={})=>key.replace(/\{(\w+)\}/g,(_,name)=>String(vars[name]??""));
function wkMomentHash(value){
  let n=2166136261;
  for(const char of String(value))n=Math.imul(n^char.charCodeAt(0),16777619);
  return n>>>0;
}
function wkMomentCupOpponent(kind){
  const clubs=careerCupOpponents(kind);
  const others=(clubs||[]).filter(c=>c!==S.club.name);
  return others.length?others[wkMomentHash(kind+"|"+S.club.name+"|"+S.season)%others.length]:wkMomentText("The opposition");
}
function wkMomentCup(kind,cup,won,pending=false){
  const seed=wkMomentHash(kind+"|"+S.club.name+"|"+S.season);
  const decider=pending||seed%5===0?"pens":seed%5===1?"et":"normal";
  const ourScore=decider==="pens"?1:won?(decider==="et"?2:1+seed%3):decider==="et"?1:seed%2;
  const theirScore=decider==="pens"?1:won?(decider==="et"?1:ourScore-1):ourScore+1;
  return {kind,cup,won,pending,decider,ourScore,theirScore,
    us:S.club.name,them:pending?S.pendingCupPenalty.opponent:wkMomentCupOpponent(kind)};
}
function wkMomentLastDay(block){
  if(!block?.fixtures?.length)return null;
  const f=block.fixtures.at(-1),points=f.for>f.against?3:f.for===f.against?1:0;
  const total=S.ssn.tp||0,played=S.ssn.gp||1;
  const places=[0,1,3].map(p=>standingForPoints(total-points+p,played));
  let stake="personal";
  if(places[0]!==1&&places[2]===1)stake=S.tier<3?"promotion":"title";
  else if(S.tier>0&&S.tier<4&&places[0]>=18&&places[2]<18)stake="survival";
  else if(S.tier===3&&places[0]>4&&places[2]<=4)stake="europe";
  else if(places[0]===1||(S.tier>0&&S.tier<4&&places[2]>=18))stake="settled";
  const good=!!(f.player&&(f.player.rating>=7.2||f.player.goals||f.player.assists));
  const looking=stake==="personal"&&S.tier<4&&ovr()>=LEAGUES[S.tier+1].avg-8;
  // Actual support rather than an ornamental scout label. This is applied once,
  // at the same checkpoint as the match block, never during playback.
  const priorApproval=S.mgr??55;
  if(stake==="personal"&&good){
    S.mgr=clamp((S.mgr??55)+2,0,100);
    if(looking)S.flags.finaleScout=S.season;
  }
  return {kind:"league",us:S.club.name,them:f.opponent,ourScore:f.for,theirScore:f.against,
    home:f.home,stake,good,approvalGain:(S.mgr??55)-priorApproval,played:!!f.player,looking,goals:f.player?.goals??0,assists:f.player?.assists??0,place:block.posNow};
}
function wkMomentTimeline(m){
  const length=m.decider==="et"||m.decider==="pens"?120:90;
  const regUs=m.decider==="et"?Math.min(m.ourScore,m.theirScore):m.ourScore;
  const regThem=m.decider==="et"?regUs:m.theirScore;
  const events=[];
  const times=[11,24,37,53,64,76,84,88];
  let own=0;
  const goals=[];
  for(let i=0;i<Math.max(regUs,regThem);i++){
    if(i<regThem)goals.push("them");
    if(i<regUs)goals.push("us");
  }
  goals.forEach((team,i)=>{
    const minute=goals.length<=times.length?times[Math.floor(i*times.length/goals.length)]:10+Math.floor(i*78/goals.length);
    let key,vars;
    if(team==="us"){
      own++;
      key=own<=m.goals?"You scored!":own<=(m.goals||0)+(m.assists||0)?"You assisted!":"{team} score.";
      vars={team:m.us};
    }else{key="{team} score.";vars={team:m.them};}
    events.push({minute,team,key,vars});
  });
  events.push({minute:45,key:"Half-time"});
  if(length>90)events.push({minute:90,key:"Level after 90 minutes. Extra time."});
  if(m.decider==="et"){
    const team=m.ourScore>regUs?"us":"them";
    events.push({minute:113,team,key:"{team} score.",vars:{team:team==="us"?m.us:m.them}});
  }
  if(m.decider==="pens")events.push({minute:120,key:"Still level. It goes to penalties."});
  return {length,events:events.sort((a,b)=>a.minute-b.minute)};
}
function wkMomentStake(m){
  if(m.kind!=="league")return "The whole season comes down to this.";
  const key={
    promotion:"One last result could put you on promotion pace.",title:"The title is still in reach.",
    survival:"There’s still a chance to stay up.",europe:"A European place is still in reach.",
    settled:"The table won’t change the big picture. One last match for the fans.",
    personal:m.looking?"A scout is in the stands. The gaffer wants to see who still puts a shift in.":"The gaffer wants to see who still puts a shift in."
  }[m.stake];
  return key;
}
function wkMomentResult(m){
  if(m.kind==="league"){
    if(m.stake==="personal"&&m.good&&m.looking)return "The scout wants a word. The gaffer noticed your shift, too.";
    if(m.stake==="personal"&&m.good&&m.approvalGain===2)return "Your shift didn’t go unnoticed. Manager approval +2.";
    if(!m.played)return "You didn’t play in this match.";
    return "Final league position: {position}.";
  }
  return m.won?"You won the final.":"You lost the final.";
}
function wkMomentHTML(text){return String(text).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
const wkMomentPitch=`<svg class="wk-mm-pitch" viewBox="0 0 660 125" aria-hidden="true">
  <path fill="#382e42" d="M0 0h660v125H0z"/><path fill="#77536b" d="M0 31h660v34H0z"/>
  <path d="M0 42h660m-660 12h660" fill="none" stroke="#ca8a8d" opacity=".55" stroke-width="2" stroke-dasharray="4 8"/>
  <path fill="#4f7455" d="M0 65h660v60H0z"/><path fill="#5c825d" d="M0 93h660v19H0z"/>
  <path d="M0 87h660M171 87l-24 36h366l-24-36M240 87l-10 20h200l-10-20" fill="none" stroke="#dfdfab" opacity=".7" stroke-width="2"/>
  <path d="M50 65V18m560 47V18" stroke="#241c2b" stroke-width="5"/>
  <path fill="#ffe09e" d="M25 12h50v11H25zm560 0h50v11h-50z"/>
  <path fill="#ffe09e" opacity=".19" d="M26 23h48l115 86H0zm560 0h48l26 86H471Z"/>
  <ellipse cx="330" cy="91" rx="78" ry="5" fill="#263b34" opacity=".4"/>
  <path d="M266 87V49h128v38l-12-12H278z" fill="#334a46" stroke="#d4d9b5" stroke-width="2.6" stroke-linejoin="round"/>
  <path d="M278 75V57h104v18H278m-8-7h120m-100-18v35m13-35v35m13-35v35m14-35v35m14-35v35m13-35v35m13-35v35" stroke="#c2cfb2" stroke-width="1.4" opacity=".8" fill="none"/>
  <path d="M266 87V49h128v38" fill="none" stroke="#27312d" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M266 87V49h128v38" fill="none" stroke="#fff3d7" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M324 109h12" stroke="#fff3d7" opacity=".75" stroke-width="2.4" stroke-linecap="round"/>
</svg>`;
const wkCupWinnersArt=`<svg class="wk-cw-art" viewBox="0 0 600 236" aria-hidden="true">
  <path fill="#392d42" d="M0 0h600v236H0z"/>
  <path fill="#77536b" d="M0 120q300-56 600 0v70H0z"/>
  <path d="M0 133q300-54 600 0M0 150q300-54 600 0" fill="none" stroke="#d483a2" stroke-width="5" stroke-dasharray="2 13" stroke-linecap="round"/>
  <path fill="#537953" d="M0 176h600v60H0z"/><path fill="#62855b" d="M0 189h600v11H0zm0 26h600v15H0z"/>
  <path d="m0 72 205 119H0zm600 0L395 191h205z" fill="#ffd995" opacity=".17"/>
  <path d="M30 59v75m540-75v75" stroke="#211a29" stroke-width="8"/>
  <path fill="#ffe1a3" d="M8 53h44v14H8zm540 0h44v14h-44z"/>
  <circle cx="300" cy="110" r="87" fill="#542e4e" stroke="#c36a94" stroke-width="3"/>
  <g fill="none" stroke-linecap="round" stroke-width="5"><path stroke="#e86ca2" d="m112 77 8 10m56 79-8 10m300-55 9-6m-54-50-10 8"/><path stroke="#ffe1a3" d="m173 50 12 3m-70 92 11-5m326 36 8 11m48-121 4 12"/><path stroke="#95c7e2" d="m101 112-5 9m111-88 4 10m183-7 3-10m105 126-10 5"/></g>
  <path d="M213 187h174l18 17H195z" fill="#d96a9e" stroke="#231d25" stroke-width="4" stroke-linejoin="round"/>
  <path d="M195 204h210v20H195z" fill="#b44779" stroke="#231d25" stroke-width="4" stroke-linejoin="round"/>
  <ellipse cx="300" cy="187" rx="55" ry="7" fill="#2a252b" opacity=".4"/>
  <g class="wk-cw-trophy" stroke="#251e24" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
    <path fill="#f2bc53" d="M255 67h-27q0 47 38 51l-3-14q-23-4-24-26h20zm90 0h27q0 47-38 51l3-14q23-4 24-26h-20z"/>
    <path fill="#f5bd55" d="M253 56h94v34q0 39-36 47v17l21 10v13h-64v-13l21-10v-17q-36-8-36-47z"/>
    <path fill="#ffe195" stroke="none" d="M260 64h17v31q0 22 17 32-34-4-34-39zm41 74h4v25h-15v-3l11-5z"/>
    <path d="M251 56h98M271 165h58" fill="none"/>
    <path fill="#fff1be" stroke-width="2" d="m300 77 5 11 12 2-9 8 2 12-10-6-10 6 2-12-9-8 12-2z"/>
  </g>
</svg>`;
function wkMomentIsCupWinner(m){return m.won===true&&(m.kind==="dc"||m.kind==="ec");}
function wkCupWinnersMarkup(m){
  if(!wkMomentIsCupWinner(m))return "";
  const t=(key,vars)=>wkMomentHTML(wkMomentText(key,vars));
  const phase=m.decider==="pens"?"Won on penalties":m.decider==="et"?"After extra time":"Full time";
  const recap=m.penalty
    ? (m.penalty.simulated?'<p>'+t("Simulated kick.")+'</p>':'')+'<p>'+t(m.penalty.kick)+'</p>'
    : '<details class="wk-cw-highlights"><summary>'+t("Match highlights")+'</summary><ol class="wk-mm-feed">'+
      wkMomentTimeline(m).events.slice().reverse().map(e=>'<li><span>'+e.minute+'′</span><span>'+t(e.key,e.vars)+'</span></li>').join("")+'</ol></details>';
  return '<section class="wk-cw" aria-labelledby="wk-cw-title">'+wkCupWinnersArt+
    '<div class="kicker">'+wkMomentHTML(m.cup)+'</div><h2 id="wk-cw-title" tabindex="-1">'+t("Cup winners!")+'</h2>'+
    '<p>'+t("Congratulations, {team}!",{team:m.us})+'</p><div class="wk-mm-board"><div class="wk-mm-phase">'+t(phase)+
    '</div><div class="wk-mm-teams"><span>'+wkMomentHTML(m.us)+'</span><strong class="wk-mm-score">'+
    wkMomentHTML(m.ourScore)+'–'+wkMomentHTML(m.theirScore)+'</strong><span>'+wkMomentHTML(m.them)+'</span></div></div>'+
    '<div class="wk-mm-actions"><button type="button" class="btn" data-cw-continue>'+t("Continue →")+'</button></div>'+recap+'</section>';
}
function renderCupWinners(m,onContinue){
  card(wkCupWinnersMarkup(m));
  const slide=document.querySelector(".wk-cw");
  slide.querySelector('[data-cw-continue]').addEventListener("click",onContinue,{once:true});
  slide.querySelector("h2").focus({preventScroll:true});
  slide.scrollIntoView({block:"start",behavior:"instant"});
}
function renderCareerMoment(m,onContinue,onCelebrate){
  const title=wkMomentText(m.kind==="league"?"Final day":m.kind==="wc"?"World Cup final":m.kind==="ec"?"European Cup final":"{cup} final",{cup:m.cup});
  const t=(key,vars)=>wkMomentHTML(wkMomentText(key,vars));

  card('<section class="wk-mm" aria-labelledby="wk-mm-title">'+wkMomentPitch+
    '<div class="kicker">'+titleEsc(title)+'</div><h2 id="wk-mm-title">'+t(m.kind==="league"?"One last league match":"One match for the cup")+'</h2><p>'+t(wkMomentStake(m))+'</p>'+
    '<div class="wk-mm-board"><div class="wk-mm-phase">'+t("Kick-off")+'</div><div class="wk-mm-teams"><span>'+titleEsc(m.us)+'</span><strong class="wk-mm-score">0–0</strong><span>'+titleEsc(m.them)+'</span></div>'+
    (m.kind==="league"?'<div class="wk-mm-venue">'+t(m.home?"Home":"Away")+'</div>':'')+'</div>'+
    '<div class="wk-mm-actions"><button type="button" class="btn" data-mm="play">'+t("Play match")+'</button><button type="button" class="btn alt" data-mm="skip">'+t(m.pending?"Skip to shootout":"Skip to result")+'</button></div><ol class="wk-mm-feed" aria-live="polite"></ol></section>');
  function titleEsc(v){return wkMomentHTML(v);}
  const root=document.querySelector(".wk-mm"), actions=root.querySelector(".wk-mm-actions");
  const phase=root.querySelector(".wk-mm-phase"), score=root.querySelector(".wk-mm-score"), feed=root.querySelector(".wk-mm-feed");
  const {length,events}=wkMomentTimeline(m);
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
  let tick=0,minutes=0,next=0,us=0,them=0,done=false,watched=false;
  const append=(minute,key,vars)=>{
    const li=document.createElement("li"), when=document.createElement("span"), desc=document.createElement("span");
    when.textContent=minute;desc.textContent=wkMomentText(key,vars);
    if(key==="You scored!"||key==="You assisted!")desc.classList.add("wk-mm-contribution");
    li.append(when,desc);feed.prepend(li);
  };
  function telemetry(action){if(typeof window.WKAnalytics?.moment==="function")window.WKAnalytics.moment(action,{dc:"domestic_final",ec:"european_final",wc:"world_final",league:"league_finale"}[m.kind]);}
  function finish(){
    if(done)return;
    done=true;clearInterval(tick);
    const penalty=m.pending&&S?.pendingCupPenalty;
    phase.textContent=wkMomentText(penalty||m.decider==="pens"?"Penalties":m.decider==="et"?"After extra time":"Full time");
    if(penalty)append("120′","The shootout is up next.");
    else if(m.decider==="pens")append("",m.won?"You won the shootout.":"You lost the shootout.");
    else if(m.kind==="league"){
      append("", "Final league position: {position}.",{position:m.place});
      if(wkMomentResult(m)!=="Final league position: {position}.")append("",wkMomentResult(m));
    }else append("",wkMomentResult(m));
    if(!penalty&&wkMomentIsCupWinner(m)&&onCelebrate){onCelebrate();return;}
    actions.innerHTML='<button type="button" class="btn">'+t(penalty?"Take the penalty":"Continue →")+'</button>';
    const button=actions.querySelector("button");button.addEventListener("click",onContinue,{once:true});
    button.focus({preventScroll:true});
  }
  function reveal(until){
    while(events[next]&&events[next].minute<=until){
      const e=events[next++];
      if(e.team==="us")us++;else if(e.team==="them")them++;
      append(e.minute+"′",e.key,e.vars);
    }
    score.textContent=us+"–"+them;
    if(until>=length)finish();
    else phase.textContent=(until>90?wkMomentText("Extra time")+" · ":"")+until+"′";
  }
  root.querySelector('[data-mm="skip"]').addEventListener("click",()=>{telemetry("skip");reveal(length);});
  const play=root.querySelector('[data-mm="play"]');
  play.addEventListener("click",()=>{
    if(watched)return;
    watched=true;play.hidden=true;telemetry("watch");reveal(1);
    if(reduce){reveal(length);return;}
    tick=setInterval(()=>{
      if(!root.isConnected){clearInterval(tick);return;}
      minutes=Math.min(length,minutes+2);reveal(minutes);
    },220);
  });
}
function showRegularLeagueBlock(){
  const block=S?.lastLeagueBlock;
  if(!block)return go();
  const m=block.moments?.[block.momentIndex||0];
  if(m?.kind==="dc"||m?.kind==="ec")repairCareerCupOpponent(block,m);
  if(S.pendingCupPenalty&&(!m?.pending||S.pendingCupPenalty.revealed||S.pendingCupPenalty.result)){showCupPenalty();return;}
  if(!m){renderMatchBlock(block);return;}
  const advance=()=>{
    if(S?.lastLeagueBlock!==block||block.moments?.[block.momentIndex||0]!==m)return;
    if(m.pending&&S.pendingCupPenalty){S.pendingCupPenalty.revealed=true;save();showCupPenalty();return;}
    block.momentIndex=(block.momentIndex||0)+1;save();showRegularLeagueBlock();
  };
  if(wkMomentIsCupWinner(m)&&m.winnerRevealed){renderCupWinners(m,advance);return;}
  renderCareerMoment(m,advance,()=>{
    if(S?.lastLeagueBlock!==block||block.moments?.[block.momentIndex||0]!==m)return;
    m.winnerRevealed=true;save();renderCupWinners(m,advance);
  });
}
if(typeof module!=="undefined"&&module.exports)module.exports={wkMomentTimeline,wkMomentStake,wkMomentHash,wkCupWinnersMarkup};
