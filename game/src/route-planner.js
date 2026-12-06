// Plotting a burn before you light it: what the leg costs, whether the
// tanks can pay, and whether a depot detour turns a no into a yes.

import { colonyById } from './world-data.js';

// Propellant for a leg, assuming one honest burn and one brake at the far end.
export function burnEstimate(fromX, fromY, colony) {
  const dist = Math.hypot(colony.x - fromX, colony.y - fromY);
  return { dist: Math.round(dist), burn: Math.max(3, Math.round(dist / 34)) };
}

export function planRoute(ship, targetId, colonies) {
  const target = colonyById(targetId);
  if (!target) return null;
  const direct = burnEstimate(ship.x, ship.y, target);
  const plan = {
    target, direct,
    affordable: direct.burn <= ship.propellant,
    spare: Math.round(ship.propellant - direct.burn),
    via: null,
  };
  if (!plan.affordable) {
    // Cheapest depot detour that still gets the letter there.
    let best = null;
    for (const depot of colonies.filter((c) => c.kind === 'depot')) {
      const leg1 = burnEstimate(ship.x, ship.y, depot);
      const leg2 = burnEstimate(depot.x, depot.y, target);
      if (leg1.burn <= ship.propellant && (!best || leg1.burn + leg2.burn < best.total)) {
        best = { depot, leg1, leg2, total: leg1.burn + leg2.burn };
      }
    }
    plan.via = best;
  }
  return plan;
}

// The next colony worth plotting to: nearest unresolved letter first.
export function suggestedTarget(ship, letters) {
  let best = null, bestDist = Infinity;
  for (const letter of letters) {
    if (letter.state === 'delivered' || letter.state === 'returned') continue;
    const c = colonyById(letter.dest);
    const d = Math.hypot(c.x - ship.x, c.y - ship.y);
    if (d < bestDist) { bestDist = d; best = c.id; }
  }
  return best;
}
