/* Career Duel v1: no account, server, or changes to the standard save slot. */
const DUEL_PREFIX = "wk_duel_v1:";
let duelView = null;
let duelCreate = false;
function duelId(d) { return d.seed + "." + d.mode + "." + d.length; }
function duelStorageKey(d) { return DUEL_PREFIX + duelId(d) + ":" + d.seat; }
function duelLabels(d) {
  return (d.mode === "same" ? "Same Player" : "Own Player") + " · " +
    (d.length === "full" ? "Full Career" : "3-Season Sprint");
}
function duelConfig(id, seat) {
  const m = /^([a-f0-9]{8})\.(same|own)\.(full|sprint)$/.exec(id || "");
  return m && (seat === "1" || seat === "2") ? {seed:m[1],mode:m[2],length:m[3],seat:Number(seat)} : null;
}
function duelRead(d) {
  try { return JSON.parse(localStorage.getItem(duelStorageKey(d))) || {}; } catch { return {}; }
}
function duelWrite(d, value) {
  try {
    localStorage.setItem(duelStorageKey(d), JSON.stringify(value));
    localStorage.setItem(DUEL_PREFIX + "latest", duelId(d) + ":" + d.seat);
    return true;
  } catch { return false; }
}
function duelLatest() {
  try {
    const [id,seat] = (localStorage.getItem(DUEL_PREFIX + "latest") || "").split(":");
    return duelConfig(id,seat);
  } catch { return null; }
}
function duelEscape(s) {
  return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function duelScore(raw, d) {
  if (!raw || typeof raw !== "object" || typeof raw.name !== "string" || !raw.name.trim() || raw.name.length > 40 ||
      raw.seat !== 3-d.seat || typeof raw.finished !== "boolean") return null;
  for (const k of ["seasons","pts","goals","assists","trophies"]) {
    if (!Number.isSafeInteger(raw[k]) || raw[k] < 0 || raw[k] > 1e6) return null;
  }
  if (raw.seasons < 1 || raw.seasons > 30 || (d.length === "sprint" && (raw.seasons > 3 || raw.finished && raw.seasons !== 3))) return null;
  return {seat:raw.seat,name:raw.name.trim(),finished:raw.finished,seasons:raw.seasons,
    pts:raw.pts,goals:raw.goals,assists:raw.assists,trophies:raw.trophies};
}
function duelLink(d, result) {
  const url = new URL("play.html", location.href);
  const p = new URLSearchParams({duel:duelId(d),p:String(3-d.seat)});
  if (result) p.set("score", JSON.stringify(result));
  url.hash = p.toString();
  return url.href;
}
function duelFromLink() {
  if (!location.hash.startsWith("#duel=")) return false;
  const p = new URLSearchParams(location.hash.slice(1));
  const d = duelConfig(p.get("duel"),p.get("p"));
  if (!d) return false;
  const rec = duelRead(d);
  const input = p.get("score");
  if (input && input.length < 800) {
    try {
      const score = duelScore(JSON.parse(input),d);
      const previous = rec.rival;
      if (score && (!previous || !previous.finished && score.seasons >= previous.seasons || score.finished && !previous.finished)) {
        rec.rival = score;
      }
    } catch {}
  }
  if (!duelWrite(d,rec)) { alert(window.WKLocale?.t("Allow browser storage to save a Career Duel.")??"Allow browser storage to save a Career Duel."); return false; }
  duelLobby(d);
  return true;
}
function duelSetup() {
  S=null;
  const latest=duelLatest();
  card(`<div class="kicker">Play with a friend</div><h2>Career Duel</h2>
    <p>Send one link. Play when you like, then swap result links to see your careers side by side.</p>
    ${latest ? '<button class="btn gold" onclick="duelLobby(duelLatest())">Open latest duel</button>' : ""}
    <form onsubmit="createDuel(event)">
      <fieldset class="duel-options"><legend>Player</legend>
        <label><input type="radio" name="mode" value="same" checked> <b>Same Player</b><span>Same prospect, club and starting form. Your choices decide what happens next.</span></label>
        <label><input type="radio" name="mode" value="own"> <b>Own Player</b><span>Build your own player as usual. Compare two different career paths.</span></label>
      </fieldset>
      <fieldset class="duel-options"><legend>Length</legend>
        <label><input type="radio" name="length" value="full" checked> <b>Full Career</b><span>Play until retirement.</span></label>
        <label><input type="radio" name="length" value="sprint"> <b>3-Season Sprint</b><span>Finish at the end of season three.</span></label>
      </fieldset>
      <button class="btn" type="submit">Create duel</button>
    </form>
    <button class="btn alt" onclick="screenStart()">Back to main menu</button>`);
}
function createDuel(e) {
  e.preventDefault();
  const form = new FormData(e.currentTarget);
  const seed = crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(8,"0");
  const d = duelConfig(seed + "." + form.get("mode") + "." + form.get("length"),"1");
  if (!d) return;
  if (!duelWrite(d,{})) { alert(window.WKLocale?.t("Allow browser storage to save a Career Duel.")??"Allow browser storage to save a Career Duel."); return; }
  duelLobby(d);
}
function duelColumn(label, score) {
  if (!score) return `<div class="duel-column"><h3>${label}</h3><p>No result yet.</p></div>`;
  const stat = (name,value) => `<div class="duel-stat"><span>${name}</span><b>${value.toLocaleString()}</b></div>`;
  return `<div class="duel-column"><h3>${label}</h3><p><b>${duelEscape(score.name)}</b><br><span>${score.finished ? "Finished" : "In progress"}</span></p>
    ${stat("Seasons",score.seasons)}${stat("Legacy points",score.pts)}${stat("Goals",score.goals)}${stat("Assists",score.assists)}${stat("Trophies",score.trophies)}</div>`;
}
function duelLobby(d) {
  if (!d) return duelSetup();
  duelView=d; duelCreate=false; S=null;
  const r=duelRead(d);
  const verdict=r.own?.finished && r.rival?.finished
    ? (r.own.pts===r.rival.pts ? "It’s a draw!" : r.own.pts>r.rival.pts ? "You win on legacy points!" : "Your friend wins on legacy points!") : "";
  card(`<div class="kicker">${duelLabels(d)}</div><h2>Career Duel</h2>
    <p>Play at your own pace. Your normal career stays separate.</p>
    ${verdict ? `<p><b>${verdict}</b></p>` : ""}
    <div class="duel-grid">${duelColumn("You",r.own)}${duelColumn("Friend",r.rival)}</div>
    ${r.own?.finished ? "" : `<button class="btn gold" onclick="playDuel()">${r.save ? "Resume duel career" : "Start duel career"}</button>`}
    <button class="btn alt" onclick="duelShare(false)">Share invite link</button>
    ${r.own ? '<button class="btn alt" onclick="duelShare(true)">Share my result link</button>' : ""}
    <p style="margin-top:10px">Open your friend’s result link on this device to update their column. Results are shared by players, not verified by a leaderboard.</p>
    <button class="btn alt" onclick="duelSetup()">Duel options</button>
    <button class="btn alt" onclick="screenStart()">Back to main menu</button>`);
}
function duelShare(result) {
  if (!duelView) return;
  const r = duelRead(duelView);
  if (result && !r.own) return;
  const text = result ? "Wonderkid Career Duel: " + r.own.pts + " legacy points after " + r.own.seasons + " season(s)." : "Play me in a Wonderkid Career Duel!";
  shareTxt(text + "\n" + duelLink(duelView,result ? r.own : null));
}
function playDuel() {
  if (!duelView) return;
  const r = duelRead(duelView);
  if (r.own?.finished) return;
  if (r.save) { S=r.save; resumeDuel(); return; }
  if (duelView.mode === "own") { duelCreate=true; screenCreate(); return; }
  newGame("","","ST",[],false,null,duelView);
  showDuelTraining();
}
function showDuelTraining() {
  card(`<div class="kicker">${duelLabels(S.duel)} · Season ${S.season}</div>
    <h2>${duelEscape(S.name)} at ${duelEscape(S.club.name)}</h2>
    <p>${POSITIONS[S.pos].label} from ${S.country}. Traits: ${S.traits.map(t=>TRAITS[t].t).join(" + ")}.</p>
    <p>Choose your training focus:</p>${trainBtns()}`);
}
function resumeDuel() {
  window.WKAnalytics?.language();
  if (S.duelReview) { window._lastRes=S.duelReview; renderReview(S.duelReview); return; }
  if (S.phase==="training") { showDuelTraining(); return; }
  if (S.pendingEvent) { showEvent(EVENTS.find(e=>e.id===S.pendingEvent)); return; }
  if (!S.wc && S.phase==="afterMove") { afterMove(); return; }
  if (!S.wc && S.phase==="beforeTraining") { preSeason(); return; }
  const action=S.wc ? (S.wc.out || S.wc.champ ? "wcSummary()" : "wcMatch()") :
    S.phase==="playAfterChoice" ? "playWeek()" : "go()";
  card(`<div class="kicker">${duelLabels(S.duel)}</div><h2>Season ${S.season} · ${duelEscape(S.club.name)}</h2>
    <button class="btn" onclick="${action}">Continue →</button>`);
}
function duelSnapshot(finished) {
  return {seat:S.duel.seat,name:S.name,finished,seasons:S.car.seasons.length,pts:legacy().pts,
    goals:S.car.goals,assists:S.car.assists,trophies:S.car.trophies.length};
}
function duelEnd() {
  const d=S.duel, r=duelRead(d);
  r.own=duelSnapshot(true);
  delete r.save;
  if (!duelWrite(d,r)) { alert(window.WKLocale?.t("Couldn’t save this result. Keep this tab open and try again.")??"Couldn’t save this result. Keep this tab open and try again."); return; }
  window.WKAnalytics?.finish(S);
  duelLobby(d);
}
function duelCheckpoint(phase) {
  if(S?.duel || S?.daily){ S.phase=phase; save(); }
}
// Screen copy must not change the simulation's random state when re-rendered.
function duelFlavor(fn) {
  if (!S?.duel && !S?.daily) return fn();
  const seed=S.rngState;
  try { return fn(); } finally { S.rngState=seed; }
}
