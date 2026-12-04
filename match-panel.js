/* A presentation-only snapshot of the last league match block. */
function matchDetailsPanel(fixtures) {
  if (!Array.isArray(fixtures)) return "";
  const rows = fixtures.slice(-4).filter(m =>
    m && typeof m.opponent === "string" && m.opponent.trim() &&
    Number.isInteger(m.for) && m.for >= 0 && Number.isInteger(m.against) && m.against >= 0
  );
  if (!rows.length) return "";
  const escape = value => String(value).replace(/[&<>"']/g, ch =>
    ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[ch]
  );
  const whole = value => Number.isInteger(value) && value >= 0 ? String(value) : "—";
  const renderRow = m => {
    const result = m.for > m.against ? "Win" : m.for < m.against ? "Loss" : "Draw";
    const place = m.home === false ? "Away" : "Home";
    const rating = Number.isFinite(m.player?.rating) ? m.player.rating.toFixed(1) : "—";
    const stats = m.player
      ? `<dl class="match-detail__stats">
          <div><dt>Goals</dt><dd>${whole(m.player.goals)}</dd></div>
          <div><dt>Assists</dt><dd>${whole(m.player.assists)}</dd></div>
          <div><dt>Rating</dt><dd>${rating}</dd></div>
        </dl>`
      : '<div class="match-detail__absence">Did not play</div>';
    return `<li class="match-detail__item">
      <div class="match-detail__heading">
        <div class="match-detail__team">
          <b data-wk-no-localize>${escape(m.opponent)}</b>
          <span>${place}</span>
        </div>
        <div class="match-detail__score">
          <b><span aria-label="Your club score">${m.for}</span><span aria-hidden="true">–</span><span aria-label="Opponent score">${m.against}</span></b>
          <span class="match-detail__result" data-result="${result.toLowerCase()}">${result}</span>
        </div>
      </div>
      ${stats}
    </li>`;
  };
  const list = `<div class="match-detail__context">Latest league matches · Your club’s score first</div>
    <ul class="match-detail__list">${rows.map(renderRow).join("")}</ul>`;
  return `<aside class="match-detail" aria-label="Match details">
    <div class="match-detail__desktop"><h3>Match details</h3>${list}</div>
    <details class="match-detail__mobile"><summary>Match details</summary>${list}</details>
  </aside>`;
}
