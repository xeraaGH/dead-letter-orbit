// Drawing the Kite Arm: banded planets with postmarks, wind lanes you
// can ride, a dashed plotted route, and a cream-and-red mail tug whose
// engine flame tells you exactly what the drift is doing.

import { WIND_LANES } from './world-data.js';

export const INK = '#f3e5c3';
export const RED = '#e4573d';
export const AMBER = '#f2b544';
export const TEAL = '#57c7b8';

function seeded(seed) {
  let s = seed;
  return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
}

export function drawBackdrop(ctx, cam, w, h, time) {
  const grad = ctx.createRadialGradient(w * 0.62, h * 0.34, 80, w * 0.5, h * 0.5, w * 0.95);
  grad.addColorStop(0, '#10233f');
  grad.addColorStop(0.55, '#0a1730');
  grad.addColorStop(1, '#050b18');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Nebula washes in postal colours, parallaxed behind everything.
  const blobs = [
    [0.22, 0.3, 340, 'rgba(87,199,184,0.10)'], [0.78, 0.2, 420, 'rgba(141,127,214,0.12)'],
    [0.55, 0.82, 380, 'rgba(228,87,61,0.08)'], [0.9, 0.72, 300, 'rgba(242,181,68,0.07)'],
  ];
  for (const [fx, fy, r, col] of blobs) {
    const x = fx * w - (cam.x * 0.03 % 120), y = fy * h - (cam.y * 0.03 % 90);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();
  }

  // Two star layers; the near one drifts against the camera.
  for (const [par, count, size, alpha] of [[0.12, 170, 1.4, 0.55], [0.3, 110, 2.2, 0.9]]) {
    const rnd = seeded(par === 0.12 ? 4242 : 777);
    ctx.fillStyle = `rgba(243,229,195,${alpha})`;
    for (let i = 0; i < count; i++) {
      const sx = ((rnd() * (w + 240) - cam.x * par) % (w + 240) + w + 240) % (w + 240) - 120;
      const sy = ((rnd() * (h + 240) - cam.y * par) % (h + 240) + h + 240) % (h + 240) - 120;
      const tw = 0.6 + 0.4 * Math.sin(time * 1.7 + i * 1.3);
      ctx.globalAlpha = alpha * tw;
      ctx.fillRect(sx, sy, size, size);
    }
    ctx.globalAlpha = 1;
  }
}

export function drawWindLanes(ctx, time) {
  ctx.save();
  for (const lane of WIND_LANES) {
    ctx.strokeStyle = 'rgba(87,199,184,0.11)';
    ctx.lineWidth = 30;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(lane.x1, lane.y1); ctx.lineTo(lane.x2, lane.y2); ctx.stroke();
    // Chevron streamers flowing along the lane.
    const dx = lane.x2 - lane.x1, dy = lane.y2 - lane.y1;
    const len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
    ctx.strokeStyle = 'rgba(140,235,220,0.55)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 9; i++) {
      const t = ((i / 9) + (time * 0.035)) % 1;
      const x = lane.x1 + dx * t, y = lane.y1 + dy * t;
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
      ctx.beginPath(); ctx.moveTo(-13, -11); ctx.lineTo(4, 0); ctx.lineTo(-13, 11); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(140,235,220,0.85)';
    ctx.font = '600 19px Georgia, serif';
    ctx.fillText(lane.label, lane.x1 + dx * 0.42, lane.y1 + dy * 0.42 - 38);
  }
  ctx.restore();
}

export function drawRoute(ctx, ship, plan, time) {
  if (!plan) return;
  ctx.save();
  const leg = (x1, y1, x2, y2, ok) => {
    ctx.strokeStyle = ok ? 'rgba(242,181,68,0.95)' : 'rgba(228,87,61,0.95)';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([16, 12]);
    ctx.lineDashOffset = -time * 42;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.setLineDash([]);
  };
  if (plan.via) {
    leg(ship.x, ship.y, plan.via.depot.x, plan.via.depot.y, true);
    leg(plan.via.depot.x, plan.via.depot.y, plan.target.x, plan.target.y, true);
  } else {
    leg(ship.x, ship.y, plan.target.x, plan.target.y, plan.affordable);
  }
  // Target reticle with the burn figure riding on it.
  const t = plan.target;
  ctx.strokeStyle = AMBER; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(t.x, t.y, t.r + 26 + Math.sin(time * 3) * 4, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#0a1730';
  const label = plan.via
    ? `via ${plan.via.depot.name} · burn ${plan.via.leg1.burn}+${plan.via.leg2.burn}`
    : `burn ${plan.direct.burn} · ${plan.affordable ? `${plan.spare} to spare` : 'TANKS SHORT'}`;
  ctx.font = '700 21px Georgia, serif';
  const tw = ctx.measureText(label).width + 24;
  // Label rides left of the planet so the ledger never clips it.
  roundRect(ctx, t.x - t.r - tw - 18, t.y - 18, tw, 36, 9);
  ctx.fill();
  ctx.strokeStyle = 'rgba(242,181,68,0.8)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = INK; ctx.textAlign = 'center';
  ctx.fillText(label, t.x - t.r - tw / 2 - 18, t.y + 7);
  ctx.textAlign = 'left';
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawColony(ctx, colony, state, time) {
  const { x, y, r } = colony;
  ctx.save();
  // Orbit ring the colony's docks ride on.
  ctx.strokeStyle = 'rgba(243,229,195,0.22)';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 9]);
  ctx.beginPath(); ctx.arc(x, y, r + 34, 0, 6.29); ctx.stroke();
  ctx.setLineDash([]);

  if (colony.ring) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.32);
    for (const [rr, lw, col] of [[r * 1.62, 17, 'rgba(216,208,255,0.5)'], [r * 1.42, 9, 'rgba(242,181,68,0.55)']]) {
      ctx.strokeStyle = col; ctx.lineWidth = lw;
      ctx.beginPath(); ctx.ellipse(0, 0, rr, rr * 0.34, 0, 0, 6.29); ctx.stroke();
    }
    ctx.restore();
  }

  // Planet body: lit limb, banded weather, craters.
  const grad = ctx.createRadialGradient(x - r * 0.42, y - r * 0.42, r * 0.15, x, y, r * 1.08);
  grad.addColorStop(0, colony.band);
  grad.addColorStop(0.42, colony.body);
  grad.addColorStop(1, colony.shade);
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();

  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.clip();
  const rnd = seeded(x * 7 + y);
  for (let i = 0; i < 6; i++) {
    const by = y - r + (i + 0.5) * (r * 2 / 6) + (rnd() - 0.5) * 14;
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.09)';
    ctx.beginPath(); ctx.ellipse(x, by, r * 1.05, r * 0.14, 0.06, 0, 6.29); ctx.fill();
  }
  for (let i = 0; i < 7; i++) {
    const cx = x + (rnd() - 0.5) * r * 1.5, cy = y + (rnd() - 0.5) * r * 1.5, cr = 5 + rnd() * r * 0.16;
    ctx.fillStyle = 'rgba(0,0,0,0.20)';
    ctx.beginPath(); ctx.arc(cx, cy, cr, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.20)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, cr, Math.PI * 1.05, Math.PI * 1.7); ctx.stroke();
  }
  // Town lights on the night side.
  ctx.fillStyle = 'rgba(255,214,140,0.95)';
  for (let i = 0; i < 16; i++) {
    const a = rnd() * 6.28, d = rnd() * r * 0.8;
    ctx.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, 2.6, 2.6);
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(243,229,195,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.stroke();

  // Docking beacon blinking on the rim.
  const ba = time * 0.5 + x * 0.01;
  const bx = x + Math.cos(ba) * (r + 34), by = y + Math.sin(ba) * (r + 34);
  ctx.fillStyle = colony.kind === 'depot' ? AMBER : TEAL;
  ctx.beginPath(); ctx.arc(bx, by, 6, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(243,229,195,0.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(bx, by, 11 + Math.sin(time * 4) * 2.5, 0, 6.29); ctx.stroke();

  // Letter marker: an envelope flag while a letter waits here.
  const waiting = state.letters.some((l) => l.dest === colony.id
    && l.state !== 'delivered' && l.state !== 'returned');
  if (waiting) drawEnvelopeFlag(ctx, x + r * 0.72, y - r * 0.95, time);

  // Postmark once the colony has been scanned or served.
  if (state.postmarked.has(colony.id)) {
    ctx.save(); ctx.translate(x - r * 0.55, y + r * 0.62); ctx.rotate(-0.24);
    ctx.strokeStyle = 'rgba(228,87,61,0.85)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 30, 0, 6.29); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 23, 0, 6.29); ctx.stroke();
    ctx.fillStyle = 'rgba(228,87,61,0.9)';
    ctx.font = '700 11px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('POST', 0, -1); ctx.fillText('PAID', 0, 12);
    ctx.restore(); ctx.textAlign = 'left';
  }

  // Name plate.
  ctx.font = '700 25px Georgia, serif';
  const label = colony.kind === 'depot' ? `${colony.name} ⛽` : colony.name;
  const tw = ctx.measureText(label).width + 26;
  ctx.fillStyle = 'rgba(6,13,26,0.78)';
  roundRect(ctx, x - tw / 2, y + r + 44, tw, 38, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(243,229,195,0.35)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = INK; ctx.textAlign = 'center';
  ctx.fillText(label, x, y + r + 71);
  ctx.textAlign = 'left';
  ctx.restore();
}

function drawEnvelopeFlag(ctx, x, y, time) {
  const bob = Math.sin(time * 2.4) * 5;
  ctx.save(); ctx.translate(x, y + bob);
  ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 26); ctx.lineTo(0, -16); ctx.stroke();
  ctx.fillStyle = '#fff6dd';
  roundRect(ctx, 0, -34, 46, 30, 4); ctx.fill();
  ctx.strokeStyle = RED; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1, -33); ctx.lineTo(23, -16); ctx.lineTo(45, -33); ctx.stroke();
  ctx.fillStyle = RED;
  ctx.fillRect(34, -31, 9, 9);
  ctx.restore();
}

export function drawRocks(ctx, rocks, time) {
  ctx.save();
  for (const rock of rocks) {
    ctx.save(); ctx.translate(rock.x, rock.y); ctx.rotate(rock.spin + time * 0.02);
    ctx.fillStyle = '#46392e';
    ctx.strokeStyle = 'rgba(243,229,195,0.20)'; ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < rock.shape; i++) {
      const a = (i / rock.shape) * 6.29;
      const rr = rock.r * (0.72 + 0.28 * Math.sin(i * 2.7 + rock.spin * 9));
      const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath(); ctx.arc(-rock.r * 0.25, -rock.r * 0.3, rock.r * 0.34, 0, 6.29); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export function drawShip(ctx, ship, time, particles) {
  // Exhaust particles first, under the hull.
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life) * 0.75;
    ctx.fillStyle = p.col;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  ctx.scale(1.32, 1.32);

  if (ship.burning) {
    const flick = 46 + Math.sin(time * 47) * 13;
    const flame = ctx.createLinearGradient(-30, 0, -30 - flick, 0);
    flame.addColorStop(0, 'rgba(255,246,221,0.98)');
    flame.addColorStop(0.35, 'rgba(242,181,68,0.95)');
    flame.addColorStop(1, 'rgba(228,87,61,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-28, -11); ctx.lineTo(-30 - flick, 0); ctx.lineTo(-28, 11);
    ctx.closePath(); ctx.fill();
  }
  if (ship.braking) {
    ctx.fillStyle = 'rgba(87,199,184,0.85)';
    ctx.beginPath(); ctx.moveTo(34, -7); ctx.lineTo(58, 0); ctx.lineTo(34, 7); ctx.closePath(); ctx.fill();
  }

  // Parcel pods slung under the hull, stamped and strapped.
  for (const py of [-24, 24]) {
    ctx.fillStyle = '#c98d4e';
    roundRect(ctx, -22, py - 10, 40, 20, 5); ctx.fill();
    ctx.strokeStyle = '#7c5226'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-2, py - 10); ctx.lineTo(-2, py + 10); ctx.stroke();
    ctx.fillStyle = RED; ctx.fillRect(8, py - 8, 8, 8);
  }
  // Hull: a cream dart with a red stripe and a glass dome.
  ctx.fillStyle = '#f3e5c3';
  ctx.beginPath();
  ctx.moveTo(46, 0); ctx.lineTo(14, -17); ctx.lineTo(-30, -14);
  ctx.lineTo(-38, 0); ctx.lineTo(-30, 14); ctx.lineTo(14, 17);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#8a6a3b'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = RED;
  ctx.beginPath();
  ctx.moveTo(46, 0); ctx.lineTo(14, -17); ctx.lineTo(2, -15); ctx.lineTo(24, 0);
  ctx.lineTo(2, 15); ctx.lineTo(14, 17); ctx.closePath(); ctx.fill();
  // Envelope insignia on the flank.
  ctx.fillStyle = '#fff6dd';
  roundRect(ctx, -24, -9, 26, 18, 3); ctx.fill();
  ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-23, -8); ctx.lineTo(-11, 2); ctx.lineTo(1, -8); ctx.stroke();
  // Dome and antenna with a blinking lamp.
  const dome = ctx.createRadialGradient(12, -6, 2, 14, 0, 15);
  dome.addColorStop(0, '#dff6ff'); dome.addColorStop(1, '#3d7ea6');
  ctx.fillStyle = dome;
  ctx.beginPath(); ctx.arc(14, 0, 12, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#8a6a3b'; ctx.stroke();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-18, -13); ctx.lineTo(-30, -34); ctx.stroke();
  ctx.fillStyle = Math.sin(time * 5) > 0 ? RED : '#7c2d1e';
  ctx.beginPath(); ctx.arc(-30, -36, 4.6, 0, 6.29); ctx.fill();
  ctx.restore();

  // Drift vector: where inertia is taking you, drawn honestly.
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > 22) {
    ctx.save();
    ctx.strokeStyle = 'rgba(243,229,195,0.55)';
    ctx.lineWidth = 2.6; ctx.setLineDash([4, 8]);
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(ship.x + ship.vx * 1.15, ship.y + ship.vy * 1.15);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawScanPulse(ctx, pulse) {
  if (!pulse) return;
  const t = pulse.t;
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const rr = 40 + (t * 520 + i * 90) % 560;
    ctx.globalAlpha = Math.max(0, 0.75 - rr / 760);
    ctx.strokeStyle = TEAL; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(pulse.x, pulse.y, rr, 0, 6.29); ctx.stroke();
  }
  ctx.restore();
}

export function drawStamps(ctx, stamps) {
  ctx.save();
  for (const s of stamps) {
    const scale = s.t < 0.16 ? 2.1 - s.t * 6.8 : 1;
    ctx.save();
    ctx.translate(s.x, s.y - 130); ctx.rotate(-0.14); ctx.scale(scale, scale);
    ctx.globalAlpha = s.t > 2.6 ? Math.max(0, 1 - (s.t - 2.6)) : 0.96;
    ctx.strokeStyle = RED; ctx.lineWidth = 5;
    ctx.font = '900 40px Georgia, serif';
    const tw = ctx.measureText(s.text).width + 44;
    roundRect(ctx, -tw / 2, -34, tw, 68, 10); ctx.stroke();
    ctx.fillStyle = RED; ctx.textAlign = 'center';
    ctx.fillText(s.text, 0, 14);
    ctx.restore();
  }
  ctx.textAlign = 'left';
  ctx.restore();
}
