const PENALTY_PITCH = `<svg viewBox="0 0 620 338" role="img" aria-label="A goalkeeper on the goal line, with a ball on the penalty spot">
<defs><pattern id="crowd" width="28" height="13" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="2.4" fill="#efb685"/><circle cx="12" cy="8" r="2" fill="#bd6c8f"/><circle cx="23" cy="4" r="2" fill="#f5d286"/><circle cx="19" cy="10" r="2" fill="#788ca4"/></pattern><pattern id="net" width="17" height="16" patternUnits="userSpaceOnUse"><path d="M0 0h17v16" stroke="#e7ebd1" stroke-width="1" fill="none" opacity=".6"/></pattern></defs>
<path fill="#283d4e" d="M0 0h620v169H0z"/><path fill="#415569" d="M0 24q319-54 620 0v97H0z"/><path fill="url(#crowd)" d="M0 29q319-51 620 0v104H0z"/><path fill="#9b6880" d="M0 111h620v27H0z"/><path d="M0 118h620" stroke="#efb78f" stroke-width="4" stroke-dasharray="29 12"/>
<path fill="#537a4b" d="M0 139h620v199H0z"/><path fill="#608957" d="M0 184h620v41H0zm0 90h620v45H0z"/>
<path d="M0 165h620M28 282l112-117h340l112 117zM123 218h374" fill="none" stroke="#e8e0b4" stroke-width="3" opacity=".7"/><ellipse cx="310" cy="258" rx="7" ry="2.5" fill="#ece4c1"/>
<path d="M131 70h358v90H131z" fill="#263936" opacity=".58"/><path d="M131 70h358v90H131z" fill="url(#net)"/>
<path d="M126 165V67h368v98" fill="none" stroke="#1d282b" stroke-width="12" stroke-linecap="round"/><path d="M126 165V67h368v98" fill="none" stroke="#fff3d6" stroke-width="7" stroke-linecap="round"/>
<circle id="mark-left" class="spot" cx="170" cy="118" r="17"/><circle id="mark-middle" class="spot" cx="310" cy="103" r="17"/><circle id="mark-right" class="spot" cx="450" cy="118" r="17"/>
<g transform="translate(310 141)"><g id="keeper">
<ellipse cx="0" cy="18" rx="34" ry="5" fill="#24352c" opacity=".6"/>
<g stroke="#25201d" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">
<path d="m-14-11-9 26 12 2 11-17 11 17 12-2-9-26z" fill="#23384b"/>
<path d="M-18-44l-32 16-5-8 32-23 9-2h28l9 2 32 23-5 8-32-16 0 29h-36z" fill="#eeb963"/>
<circle cx="0" cy="-68" r="11" fill="#a66b52"/><path d="M-11-69q0-13 11-13 10 0 11 10l-9-1-7 3Z" fill="#2c2424"/>
<path d="m-50-38-8-4-5 5 5 7 8 1m100-9 8-4 5 5-5 7-8 1" fill="#fff0ce"/>
<path d="M-14-39h28" stroke="#cd7a4c"/>
</g></g></g>
<g transform="translate(310 256)"><g id="ball" fill="#fff3d3" stroke="#201b19" stroke-width="2"><ellipse cx="1" cy="9" rx="11" ry="3" fill="#273e36" stroke="none" opacity=".55"/><circle r="9"/><path d="m-3 -2 3-3 4 3-1 4-4 1z" fill="#242322" stroke-width="1"/><path d="m0-5 1-3m3 6 4 1m-5 3 2 5m-6-4-3 4m1-9-5 1" stroke-width="1"/></g></g>
<path d="M0 330h620" stroke="#678858" stroke-width="16"/>
</svg>`;

/* An optional, saved match moment. Daily and Duel keep the existing cup simulation. */
function maybeQueueCupPenalty(cup,winChance,apps){
  if(S.duel || S.daily || S.cup.dc.r!==4 || S.injury>0 || apps<1 || RNG()>=0.35)return false;
  const pool=careerCupOpponents("dc");
  const previous=new Set(["R32","R16","QF","SF"].map(round=>wkMomentCupOpponent("dc",round)));
  const remaining=pool.filter(name=>!previous.has(name));
  const possible=remaining.length?remaining:pool;
  const opponent=possible.length ? pick(possible) : "The opposition";
  const keeperRoll=RNG();
  S.pendingCupPenalty={
    format:"shootout",cup,opponent,keeper:keeperRoll<.4?"left":keeperRoll<.6?"middle":"right",
    simRoll:RNG(), shootoutWin:RNG()<clamp(.25+.5*winChance,.28,.72)
  };
  return true;
}
function penaltySkill(){
  return clamp((.56*S.attrs.tec+.44*S.attrs.men-40)/52+
    (S.traits.includes("deadball")?.1:0)+(S.traits.includes("clutch")?.08:0),0,1);
}
function penaltyWindow(){
  const skill=penaltySkill(), half=.08+.09*skill;
  return {min:.655-half,max:.655+half,speed:1.72-.18*skill};
}
function penaltySafe(value){
  return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function settleCupPenalty(shot,simulated=false){
  const p=S?.pendingCupPenalty;
  if(!p || p.result)return p?.result;
  const scored=shot==="goal", won=scored||p.shootoutWin;
  if(won)S.cup.dc.r=5;
  else S.cup.dc.out=true;
  if(scored)S.fan=clamp((S.fan??50)+3,0,100);
  p.result={shot,simulated,won};
  const shotCopy={goal:"You buried the penalty.",saved:"The keeper saved it.",high:"Your shot sailed over.",weak:"The shot was too soft and the keeper held it.",wide:"You sent it wide."};
  p.block.cupNotes.push("🏆 "+p.cup+" final: "+shotCopy[shot]+" "+(scored&&p.format!=="shootout"?"2–1 at full time.":won?"Your club won the shootout.":"Your club lost the shootout."));
  save(); // commit before animation so reload cannot change the outcome
  return p.result;
}
function cupPenaltyFinal(p){
  return {kind:"dc",cup:p.cup,round:"Final",us:S.club.name,them:p.opponent,won:p.result.won,pending:false,
    ourScore:p.format!=="shootout"&&p.result.shot==="goal"?2:1,theirScore:1,
    decider:p.format==="shootout"||p.result.shot!=="goal"?"pens":"normal"};
}
function continueCupPenalty(showWinners=true){
  const p=S?.pendingCupPenalty;
  if(!p?.result)return;
  if(showWinners&&p.result.won){
    p.winnerRevealed=true;save();showCupPenalty();return;
  }
  const block=p.block;
  const report=S.lastLeagueBlock;
  // The saved match is the same result used by the celebration and details panel.
  const finalIndex=block.moments?.findIndex(m=>m.kind==="dc"&&m.pending)??-1;
  if(finalIndex>=0)block.moments[finalIndex]=cupPenaltyFinal(p);
  else (block.cupRounds??=[]).push(cupPenaltyFinal(p));
  if(S.phase==="leagueReport"&&block.fixtures){
    // After JSON save/load the block stored on the pending penalty is a
    // separate object from lastLeagueBlock; retain the note just committed.
    const chosen=report?.moments?.[report.momentIndex||0];
    if(chosen?.pending||finalIndex===(report?.momentIndex||0)&&finalIndex>=0)block.momentIndex=(report?.momentIndex||0)+1;
    S.lastLeagueBlock=block;
  }
  delete S.pendingCupPenalty;
  save();
  if(S.lastLeagueBlock===block)showRegularLeagueBlock();
  else renderMatchBlock(block);
}
function showCupPenalty(){
  const p=S?.pendingCupPenalty;
  if(!p)return;
  repairCareerCupOpponent(p.block);
  if(p.result?.won&&p.winnerRevealed){
    renderCupWinners(cupPenaltyFinal(p),
      ()=>continueCupPenalty(false));
    return;
  }
  const club=penaltySafe(S.club.name),opponent=penaltySafe(p.opponent);
  const shootout=p.format==="shootout";
  const score=shootout?"1–1":p.result?.shot==="goal"?"2–1":"1–1";
  const result=p.result;
  const t=(s,vars)=>penaltySafe(wkMomentText(s,vars));
  const shotTitles={goal:"Goal! Cup winners.",saved:"Saved.",high:"Over the bar.",weak:"Too soft.",wide:"Wide."};
  const follow=result ? (result.shot==="goal"&&!shootout?"Your winning kick makes it 2–1 at full time.":result.won?"It stayed 1–1, but your club won the shootout.":"It stayed 1–1 and your club lost the shootout.") : "";
  const outcome=result
    ? `<h2 id="kick-heading" tabindex="-1">${shotTitles[result.shot]}</h2><p>${result.simulated?"Simulated kick. ":""}${t(follow)}</p><button class="btn" onclick="continueCupPenalty()">${t("Continue →")}</button>`
    : `<h2 id="kick-heading">${t(shootout?"The shootout is yours to finish":"One kick to go ahead")}</h2><p>Pick your spot, then hit Strike when the marker is in the green.</p>
       <div class="kick-aims" role="group" aria-label="Shot direction">
        <button type="button" class="btn alt" data-kick-aim="left" aria-pressed="false">Left</button>
        <button type="button" class="btn alt" data-kick-aim="middle" aria-pressed="false">Middle</button>
        <button type="button" class="btn alt" data-kick-aim="right" aria-pressed="false">Right</button>
       </div>
       <span class="kick-label">Timing bar</span><div class="kick-meter" aria-hidden="true"><span class="kick-zone"></span><span class="kick-needle"></span></div>
       <div class="kick-controls"><button type="button" class="btn" id="kick-strike" disabled>Strike</button><button type="button" class="btn alt" id="kick-simulate">Simulate</button></div>
       <p class="kick-help" id="kick-status" role="status">The bar starts after you choose a direction.</p>`;
  card(`<section id="cup-penalty" aria-labelledby="kick-heading">
    <div class="kicker">${t("{cup} final",{cup:p.cup})} · ${t(result?"Full time":shootout?"Penalties":"89th minute")}</div>
    <div class="kick-field"><div class="kick-score"><span>${club}</span><b>${score}</b><span>${opponent}</span></div>${PENALTY_PITCH}</div>
    ${outcome}</section>`);
  const host=$("cup-penalty");
  if(result){$("kick-heading").focus({preventScroll:true});return;}
  bindCupPenalty(host,p);
}
function bindCupPenalty(host,p){
  const aims=[...host.querySelectorAll("[data-kick-aim]")];
  const strike=host.querySelector("#kick-strike"), simulate=host.querySelector("#kick-simulate");
  const marker=host.querySelector(".kick-needle"), zone=host.querySelector(".kick-zone");
  const status=host.querySelector("#kick-status"), w=penaltyWindow();
  const targets={left:[170,118],middle:[310,103],right:[450,118]};
  zone.style.left=(w.min*100)+"%";zone.style.width=((w.max-w.min)*100)+"%";
  let aim=null,start=0,frame=0,locked=false,idle=0;
  const keeper=host.querySelector("#keeper"), reduce=matchMedia("(prefers-reduced-motion: reduce)").matches, idleStart=performance.now();
  function shift(now){
    if(locked||!host.isConnected||reduce)return;
    keeper.style.transform=`translate(${Math.sin((now-idleStart)/360)*30}px,${-Math.abs(Math.sin((now-idleStart)/200))*4}px)`;
    idle=requestAnimationFrame(shift);
  }
  if(!reduce)idle=requestAnimationFrame(shift);
  const measure=now=>{const v=(Math.max(0,now-start)/1000*w.speed)%2;return v<=1?v:2-v;};
  const tick=now=>{
    if(locked||!host.isConnected)return;
    marker.style.left=(measure(now)*100)+"%";
    frame=requestAnimationFrame(tick);
  };
  aims.forEach(b=>b.addEventListener("click",e=>{
    if(locked)return;
    const starting=aim===null;aim=b.dataset.kickAim;
    aims.forEach(x=>x.setAttribute("aria-pressed",String(x===b)));
    Object.keys(targets).forEach(x=>host.querySelector("#mark-"+x).classList.toggle("target",aim===x));
    strike.disabled=false;status.textContent="Strike when the marker is in the green.";
    if(e.detail===0)strike.focus({preventScroll:true});
    if(starting){start=performance.now();frame=requestAnimationFrame(tick);}
  }));
  function kick(simulated){
    if(locked||(!simulated&&!aim)||p.result||S?.pendingCupPenalty!==p)return;
    locked=true;cancelAnimationFrame(frame);cancelAnimationFrame(idle);strike.disabled=simulate.disabled=true;
    window.WKAnalytics?.moment?.(simulated?"skip":"watch","shootout");
    aims.forEach(b=>b.disabled=true);
    let direction=aim||"middle";
    let shot, timing;
    if(simulated){
      shot=p.simRoll<.58+.23*penaltySkill()?"goal":"saved";
      direction=shot==="saved"?p.keeper:p.keeper==="right"?"left":"right";
      timing=(w.min+w.max)/2;
    }else{
      timing=measure(performance.now());
      marker.style.left=timing*100+"%";
      const centre=(w.min+w.max)/2;
      shot=timing>w.max+.13?"high":timing<w.min-.12?"weak":
        timing<w.min||timing>w.max?(direction===p.keeper?"saved":"wide"):
        direction===p.keeper&&Math.abs(timing-centre)>(w.max-w.min)*.22?"saved":"goal";
    }
    settleCupPenalty(shot,simulated);
    status.textContent="The shot is on its way.";
    if(reduce||typeof host.querySelector("#ball").animate!=="function"){
      showCupPenalty();return;
    }
    const [x,y]=targets[direction], kx=targets[p.keeper][0]-310;
    const endX=shot==="wide"?(direction==="right"?515:105):x;
    const endY=shot==="high"?32:shot==="weak"?151:y;
    const ball=host.querySelector("#ball").animate([
      {transform:"translate(0px,0px) scale(1)"},
      {offset:.62,transform:`translate(${(endX-310)*.62}px,${(endY-256)*.76-16}px) scale(.78)`},
      {transform:`translate(${endX-310}px,${endY-256}px) scale(.63)`}
    ],{duration:540,fill:"forwards",easing:"ease-out"});
    keeper.animate([{transform:keeper.style.transform||"translateX(0)"},{transform:`translateX(${kx}px) rotate(${kx<0?-48:kx>0?48:0}deg)`}],{duration:470,fill:"forwards",easing:"ease-out"});
    const after=()=>{if(host.isConnected&&S?.pendingCupPenalty===p)showCupPenalty();};
    ball.finished.then(()=>setTimeout(after,300),after);
  }
  strike.addEventListener("click",()=>kick(false));
  simulate.addEventListener("click",()=>kick(true));
}
