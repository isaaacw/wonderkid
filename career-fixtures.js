/* A season's fixtures are stable across reloads and independent of interface language. */
const WK_ELITE_LOCAL = Object.freeze({
  Italy:['AC Portoalba','US Valle del Ferro','AS Fontedoro','Virtus Roccaluna','AC San Vento','Unione Costa Chiara','Pro Marina Alta','AC Borgo dei Pini','Sportiva Pontechiaro','Calcio Selva Nova','US Pietraverde','Dinamica Montechiaro','AC Lagoquieto','AS Rocca del Sole','Unione Val di Rame','Virtus Città Alta','AS Porto dei Fiori','Pro Colleverde','Calcio Torrepiana'],
  Portugal:['União de Vale Real','Atlético de Maralto','Sporting do Vale Dourado','Vitória de Torres do Sul','Academia de Ponte Nova','Desportivo da Ria Azul','Fabril do Monte do Mar','Estrela do Porto Claro','Clube de Serra Alta','Académico da Costa Verde','União de Vale do Pinhal','Atlético da Praia Clara','Sporting de Ribeira Nova','Futebol Clube de Fonteluz','Desportivo das Três Pontes','Vitória de Lagoa do Norte','Estrela do Campo Novo','Clube do Pinhal Alto','Operário de Costa Brava'],
  Netherlands:['SV Duinwijk','FC Rietdam','VV Blauwhaven','SC Westmeer','RKVV Veldpoort','FC Zandbrug','SV Groene Dijk','SC Waterhoven','VV IJsselpoort','FC Noorderzicht','AVV De Hoge Brug','VV Molenveld','SC Oude Haven','FC Lindenmeer','SV Polderzicht','VV Steenwaard','SC Kreekburg','FC Bosduin','VV Havenlicht'],
  Turkey:['Kızılova Gençlik','Gökpınar Spor','Demirkıyı SK','Akdeniz Yıldızı','Sarıvadi Spor','Mavi Gölgeler FK','Kavakkent Birlik','Çamlıtepe SK','Kuzey Hisar FK','Körfez Yelken SK','Yeşil Liman FK','Altınçay Spor','Sedir Ovası SK','Poyrazkent FK','Yeni Köprü Birlik','Taşlıdere SK','Gümüşkale FK','Kıyı Yıldırım SK','Doğu Kervan FK']
});
function careerFixtureHash(s){
  let hash=2166136261;
  for(let i=0;i<s.length;i++)hash=Math.imul(hash^s.charCodeAt(i),16777619);
  return hash>>>0;
}
function careerEliteDomesticClubs(country){
  const domestic=Object.values(WK_WORLDS).find(w=>w.country===country);
  const nationals=CLUB_NAMES[4].filter(name=>T4_INFO[name]===country);
  const extra=domestic?[...domestic.clubs[3],...domestic.clubs[2]]:WK_ELITE_LOCAL[country]||[];
  return [...nationals,...extra];
}
function careerCupOpponents(kind){
  const club=S.club.name;
  const possible=kind==="ec"
    ? (S.tier===4?CLUB_NAMES[4].filter(name=>T4_INFO[name]!==T4_INFO[club]):CLUB_NAMES[4])
    : S.tier===4?careerEliteDomesticClubs(T4_INFO[club])
    : WK_WORLDS[S.world]?.clubs[S.tier]??CLUB_NAMES[S.tier];
  return [...new Set(possible)].filter(name=>name!==club);
}
// Some saves already have a geographically impossible matchup queued. Repair
// the opponent at the next reveal, without rerolling score, kick or trophies.
function repairCareerCupOpponent(block,m){
  const pending=S.pendingCupPenalty;
  if(!m&&!pending)return;
  const kind=m?.kind??"dc", clubs=careerCupOpponents(kind);
  let changed=false;
  if(kind==="dc"&&pending&&!clubs.includes(pending.opponent)){
    const replacement=wkMomentCupOpponent("dc");
    if(pending.opponent!==replacement){pending.opponent=replacement;changed=true;}
  }
  if(m&&!clubs.includes(m.them)){
    const replacement=m.pending&&pending?pending.opponent:wkMomentCupOpponent(kind);
    if(m.them!==replacement){m.them=replacement;changed=true;}
  }
  if(kind==="dc"&&pending){
    // On reload these two saved block snapshots can be independent objects.
    const blocks=new Set([block,S.lastLeagueBlock,pending.block]);
    for(const savedBlock of blocks){
      const queued=savedBlock?.moments?.find(x=>x.kind==="dc"&&x.pending);
      if(queued&&queued.them!==pending.opponent){queued.them=pending.opponent;changed=true;}
    }
  }
  if(changed)save();
}
function careerLeagueOpponents(){
  const tier=S.tier, league=LEAGUES[tier], local=WK_WORLDS[S.world];
  let pool, clubKey=S.club.name;
  if(tier===4){
    pool=(T4_INFO[S.club.name]?careerEliteDomesticClubs(T4_INFO[S.club.name]):WK_ELITE_LOCAL.Italy).map(name=>({name,key:name}));
  }else{
    // Name sets share rating slots. Use those same slots, not the localized
    // spellings, for the fixture order, venues and synthetic opponent ratings.
    const slots=level=>CLUB_NAMES[level].map((key,slot)=>({
      key,name:local?.clubs?.[level]?.[slot]??key,
      strength:level===tier?CLUB_RATING[key]:undefined
    }));
    const near=tier===0?1:tier===3?2:tier-1;
    pool=[...slots(tier),...slots(near),...slots(tier===0?2:tier===3?1:tier+1)];
    clubKey=[0,1,2,3].flatMap(slots).find(row=>row.name===S.club.name)?.key??clubKey;
  }
  const seen=new Set([S.club.name]);
  const rows=pool.filter(row=>!seen.has(row.name)&&seen.add(row.name)).slice(0,19);
  const seed=careerFixtureHash(clubKey+'|'+S.season+'|'+tier);
  // 7 and 19 are coprime. Opponents are unique in the first circuit; venues
  // alternate when the opponents meet again in the second circuit.
  const offset=seed%rows.length, reverse=seed%2;
  return Array.from({length:4},(_,slot)=>{
    const n=S.week*4+slot, leg=Math.floor(n/rows.length);
    const i=(offset+(n%rows.length)*7)%rows.length, row=rows[i];
    return {name:row.name, home:(n%rows.length+leg+reverse)%2===0,
      strength:row.strength??(league.avg+(careerFixtureHash(row.key)%9)-4)};
  });
}

function standingForPoints(points,games,regular=true){
  const ppg=games?points/games:1.35;
  const place=clamp(Math.round(10.5-(ppg-1.35)*11),1,20);
  // Direct contributions put strong careers into contention more often.
  // A title still takes championship pace, not just a podium pace.
  return regular && place===1 && ppg<2.32 ? 2 : place;
}
function regularLeagueBlock(playerGames){
  const league=LEAGUES[S.tier];
  const edge=(S.club.str-league.avg)-(S.ssn.rivalEdge||0);
  const appearances=Array(4).fill(null);
  playerGames.forEach((p,i)=>{appearances[(i+S.week)%4]=p;});
  const fixtures=simulateCareerFixtures({
    opponents:careerLeagueOpponents(), expectedPoints:0.5+edge*0.032, playerGames:appearances, rng:RNG,leagueStrength:league.avg
  });
  const record=fixtures.map(m=>m.for>m.against?"W":m.for<m.against?"L":"D");
  return {fixtures, rec:record.join(" "),pts:record.reduce((sum,k)=>sum+(k==="W"?3:k==="D"?1:0),0)};
}

