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
function careerLeagueOpponents(){
  const tier=S.tier, league=LEAGUES[tier], local=WK_WORLDS[S.world];
  let primary, extra;
  if(tier===4){
    const country=T4_INFO[S.club.name];
    const domestic=Object.values(WK_WORLDS).find(w=>w.country===country);
    primary=CLUB_NAMES[4].filter(n=>T4_INFO[n]===country);
    extra=domestic ? [...domestic.clubs[3],...domestic.clubs[2]] : WK_ELITE_LOCAL[country] || WK_ELITE_LOCAL.Italy;
  }else{
    const list=local?.clubs||CLUB_NAMES;
    primary=list[tier];
    const near=tier===0?1:tier===3?2:tier-1;
    extra=[...list[near],...list[tier===0?2:tier===3?1:tier+1]];
  }
  const names=[...new Set([...primary,...extra])].filter(n=>n!==S.club.name).slice(0,19);
  const seed=careerFixtureHash(S.club.name+'|'+S.season+'|'+tier);
  // 7 and 19 are coprime. Opponents are unique in the first circuit; venues
  // alternate when the opponents meet again in the second circuit.
  const offset=seed%names.length, reverse=seed%2;
  return Array.from({length:4},(_,slot)=>{
    const n=S.week*4+slot, leg=Math.floor(n/names.length);
    const i=(offset+(n%names.length)*7)%names.length, name=names[i];
    const canonical=local&&tier<4 ? CLUB_NAMES[tier][primary.indexOf(name)] : name;
    const rating=tier<4 && primary.includes(name) ? CLUB_RATING[canonical] : undefined;
    return {name, home:(n%names.length+leg+reverse)%2===0,
      strength:rating??(league.avg+(careerFixtureHash(name)%9)-4)};
  });
}
function standingForPoints(points,games){
  return clamp(Math.round(10.5-((games?points/games:1.35)-1.35)*11),1,20);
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

