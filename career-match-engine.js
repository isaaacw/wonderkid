/* Regular Career only. The caller owns fixture scheduling and the league table. */
function simulateCareerFixtures({opponents, expectedPoints, playerGames, rng, leagueStrength = 65}) {
  const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
  const number = (n, fallback = 0) => Number.isFinite(n) ? n : fallback;
  const whole = n => Math.max(0, Math.floor(number(n)));
  const baseline = clamp(number(expectedPoints, 0.5), 0.07, 0.88);

  // Inverse Poisson CDF. The leftover fraction within the chosen goal band is
  // itself uniform, so both scores can use just one draw (as the old W/D/L did).
  function goalDraw(mean, uniform) {
    let mass = Math.exp(-mean), below = 0;
    for (let goals = 0; goals < 9; goals++) {
      if (uniform < below + mass) {
        return {goals, remaining: clamp((uniform - below) / mass, 0, 1 - Number.EPSILON)};
      }
      below += mass;
      mass *= mean / (goals + 1);
    }
    return {goals: 9, remaining: clamp((uniform - below) / (1 - below), 0, 1 - Number.EPSILON)};
  }

  return opponents.map((opp, index) => {
    const appearance = playerGames?.[index];
    const player = appearance ? {
      goals: whole(appearance.goals),
      assists: whole(appearance.assists),
      rating: clamp(number(appearance.rating, 6.3), 0, 10)
    } : null;
    const home = opp.home !== false;
    const competition = clamp((leagueStrength - number(opp.strength, leagueStrength)) * 0.012, -0.18, 0.18);
    const balance = clamp(baseline + competition + (home ? 0.028 : -0.028), 0.07, 0.88);
    const edge = balance - 0.5;
    // Contributions are goals for this team, not goals floating above a separate
    // result roll. A great rating also helps via pressing/defence/build-up, so
    // players without a scoring stat can still lift the club.
    const direct = player ? player.goals + player.assists : 0;
    const impact = player ? clamp(player.rating - 6.3, -2.3, 3.2) : 0;
    const attack = clamp(1.50 + edge * 3.1 + impact * 0.23 - direct * 0.21, 0.25, 3.3);
    const defence = clamp(1.04 - edge * 2.0 - impact * 0.19, 0.27, 2.45);
    const roll = clamp(number(rng(), 0.5), 0, 1 - Number.EPSILON);
    const own = goalDraw(attack, roll);
    const other = goalDraw(defence, own.remaining);
    return {opponent: opp.name, home, for: direct + own.goals, against: other.goals, player};
  });
}
