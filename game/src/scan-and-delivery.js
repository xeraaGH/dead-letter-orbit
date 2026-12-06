// The two verbs of the job: scan a colony to learn the truth about a
// letter, then dock slow and put the stamp on whatever the truth demands.

import { colonyById } from './world-data.js';

export const SCAN_RANGE = 470;
export const SCAN_COST = 18;

export function nearestColony(ship, colonies, maxDist = Infinity) {
  let best = null, bestD = maxDist;
  for (const c of colonies) {
    const d = Math.hypot(c.x - ship.x, c.y - ship.y) - c.r;
    if (d < bestD) { bestD = d; best = c; }
  }
  return best ? { colony: best, edgeDist: Math.round(bestD) } : null;
}

export function lettersFor(letters, colonyId) {
  return letters.filter((l) => l.dest === colonyId
    && l.state !== 'delivered' && l.state !== 'returned');
}

// A scan answers. It never answers kindly, but it always answers.
export function scanColony(state, colony) {
  const { ship, letters, ledger } = state;
  if (ship.battery < SCAN_COST) {
    return { ok: false, headline: 'Battery too low to scan', detail: 'Give the sail a minute. It is doing its best.' };
  }
  ship.battery -= SCAN_COST;
  state.scanPulse = { x: colony.x, y: colony.y, t: 0 };
  const waiting = lettersFor(letters, colony.id);
  if (!waiting.length) {
    ledger.push({ stamp: 'SCAN', text: `${colony.name}: no letter addressed here. ${colony.note}` });
    return { ok: true, headline: `${colony.name} — nothing for them`, detail: colony.note };
  }
  const letter = waiting[0];
  if (letter.state === 'sealed') letter.state = 'known';
  if (letter.truth === 'home') {
    ledger.push({ stamp: 'FOUND', text: `${letter.to} still lives at ${colony.name}. Dock slow, hand it over.` });
    return { ok: true, headline: `${letter.to} is home`, detail: `${colony.name} answered on the first ring. ${letter.line}` };
  }
  if (letter.truth === 'moved') {
    const fwd = colonyById(letter.forward);
    ledger.push({ stamp: 'MOVED', text: `${letter.to} left ${colony.name}. Forwarding address: ${fwd.name}.` });
    return { ok: true, headline: `${letter.to} moved on`, detail: `The quay kept a forwarding address: ${fwd.name}. That leg is on you now.` };
  }
  ledger.push({ stamp: 'GONE', text: `${letter.to} is gone. ${colony.name} keeps a memorial buoy for the unclaimed.` });
  return { ok: true, headline: `${letter.to} is gone`, detail: 'No forwarding address. Dock and stamp it RETURN TO SENDER, or leave it at the buoy.' };
}

// Docking resolves whatever is waiting here: a delivery, a forwarding
// address picked up in person, a return stamp, or a depot refill.
export function dockAt(state, colony) {
  const { ship, letters, ledger } = state;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > 95) {
    return { ok: false, headline: 'Too fast to dock', detail: `You are doing ${Math.round(speed)}. Brake with X until the ring turns green.` };
  }
  const waiting = lettersFor(letters, colony.id);
  for (const letter of waiting) {
    if (letter.state === 'sealed') {
      return { ok: false, headline: 'Scan first', detail: `Nobody signs for ${letter.to} until you know if they are here. Press SPACE.` };
    }
    if (letter.truth === 'home') {
      letter.state = 'delivered';
      const coldBonus = Math.round(state.coldSeconds / 12);
      state.score += 300 + coldBonus;
      state.stamps.push({ x: colony.x, y: colony.y, text: 'DELIVERED', t: 0 });
      ledger.push({ stamp: 'DELIVERED', text: `${letter.to}, ${colony.name}. Signed with a shaking hand. +${300 + coldBonus}` });
      return { ok: true, headline: `Delivered to ${letter.to}`, detail: letter.line };
    }
    if (letter.truth === 'moved') {
      const fwd = colonyById(letter.forward);
      letter.dest = letter.forward;
      letter.truth = 'home';
      state.score += 80;
      ledger.push({ stamp: 'FORWARDED', text: `${letter.to}'s letter re-addressed to ${fwd.name}. The route just changed.` });
      return { ok: true, headline: `Re-addressed to ${fwd.name}`, detail: 'New destination plotted. The cold clock did not care, and kept ticking.' };
    }
    letter.state = 'returned';
    state.score += 140;
    state.stamps.push({ x: colony.x, y: colony.y, text: 'RETURN TO SENDER', t: 0 });
    ledger.push({ stamp: 'RETURNED', text: `${letter.to}'s letter stamped and left at the ${colony.name} buoy.` });
    return { ok: true, headline: 'Stamped: RETURN TO SENDER', detail: 'Some letters only ever make it halfway. This one made it that far.' };
  }
  if (colony.kind === 'depot') {
    const filled = Math.round(100 - ship.propellant);
    ship.propellant = 100;
    ship.hull = Math.min(100, ship.hull + 35);
    ship.battery = 100;
    ledger.push({ stamp: 'DEPOT', text: `${colony.name}: tanks full (+${filled}), hull patched, tea accepted.` });
    return { ok: true, headline: `${colony.name} — tanks full`, detail: colony.note };
  }
  return { ok: true, headline: colony.name, detail: colony.note };
}

export function resolvedCount(letters) {
  return letters.filter((l) => l.state === 'delivered' || l.state === 'returned').length;
}
