/* The ordinary Career ballot is independent from Daily / Duel's historical vote. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.WKCareerAwards=api;})(typeof globalThis!=='undefined'?globalThis:this,()=>{
  const bounded=(n,min,max)=>Math.max(min,Math.min(max,Number(n)||0));
  const eligible=({tier,overall,rep,world})=>tier>=3&&overall>=80&&(rep>=48||world?.champ||world?.gball||world?.gb);
  function evaluate({tier,overall,avg,apps,goals,assists,position,league,domestic,european,awards=[],world}){
    const clubShare=bounded(apps/21,0,1);
    const clubForm=bounded((avg-6.15)/1.45,0,1);
    const clubCredit=clubShare*(.47+.53*clubForm);
    const international=world||{};
    const internationalCredit=international.legacy ? .65 : bounded(international.games/6,0,1)*(.50+.50*bounded((international.avg-6)/1.8,0,1));
    const personalWeights={'League Top Scorer':8,'Team of the Season':3,'⭐ League Player of the Season':13,'🌟 Young Player of the Season':7};
    const finish=position==='CB'?0:bounded(((Number(goals)||0)+(Number(assists)||0)*.65)/2.8,0,8);
    const score=(league?(tier>=4?15:8):0)*clubCredit+(domestic?7:0)*clubCredit+(european?21:0)*clubCredit+
      (international.champ?22*internationalCredit:0)+(international.gball?16:0)+(international.gb?10:0)+
      awards.reduce((total,key)=>total+(personalWeights[key]||0),0)+clubForm*14*clubShare+finish*clubShare+bounded((overall-80)/2,0,10);
    const footballPlayed=apps>=16&&avg>=7.15||international.games>=5&&(international.avg>=7.6||international.gball||international.gb);
    const majorTrophy=league&&tier>=4||european||international.champ;
    const minimum=overall<84?6:overall<88?3:!footballPlayed||!majorTrophy?2:1;
    return {score,minimum};
  }
  const names=['Yaya Kanouté','Björn Askildsen','Mateo Ferraz','Kenji Watanabe','Luca Marchetti','Sander Vliet','Rafael Nunes','Nico Serrano','Amin Sarr','Nabil El Amrani','Thiago Lobo'];
  function rankRace(input,{rivals,clubs,rng,player}){
    if(!eligible(input))return null;
    const {score,minimum}=evaluate(input);
    const tally=score+(rng()-.5)*5;
    const competition=rivals.map(r=>({n:r.n,club:r.club,rv:r,score:44+(r.q-88)*2.4+Math.min(6,r.wins*.65)+(rng()-.5)*17}));
    const used=new Set([player.n,...competition.map(r=>r.n)]);
    names.filter(name=>!used.has(name)).forEach((n,i)=>{
      // A deeper field makes the tail of the shortlist more competitive without
      // increasing the favourite's score or taking credit away from trophies.
      const fieldScore=55-Math.min(i,4)*3.8-Math.max(0,i-4)*2.4;
      competition.push({n,club:clubs[(i+Math.floor(rng()*clubs.length))%clubs.length],score:fieldScore+(rng()-.5)*13});
    });
    competition.sort((a,b)=>b.score-a.score);
    let rank=1+competition.filter(r=>r.score>tally).length;
    if(rank>competition.length)rank+=Math.min(35,Math.floor(Math.max(0,competition.at(-1).score-tally)*.85));
    rank=Math.min(50,Math.max(rank,minimum));
    const final=competition.slice();
    if(rank<=10)final.splice(rank-1,0,{...player,you:true});
    const board=final.slice(0,10).map(({n,club,you,rv},i)=>({rank:i+1,n,club,...(you?{you:true}:{}),...(rv?{rv}:{})}));
    return {rank,board};
  }
  return {eligible,evaluate,rankRace};
});
