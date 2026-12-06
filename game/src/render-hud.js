// The paper interface: a stamped title plate, resource gauges that look
// like they were printed, and the delivery ledger down the right side.

import { INK, RED, AMBER, TEAL, roundRect } from './render-space.js';
import { resolvedCount } from './scan-and-delivery.js';

function panel(ctx, x, y, w, h, alpha = 0.84) {
  ctx.fillStyle = `rgba(7,16,32,${alpha})`;
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(243,229,195,0.38)'; ctx.lineWidth = 1.8; ctx.stroke();
}

function gauge(ctx, x, y, w, label, value, max, col, suffix) {
  ctx.fillStyle = 'rgba(243,229,195,0.75)';
  ctx.font = '700 13px Georgia, serif';
  ctx.fillText(label, x, y - 6);
  ctx.fillStyle = 'rgba(243,229,195,0.16)';
  roundRect(ctx, x, y, w, 15, 7); ctx.fill();
  const frac = Math.max(0, Math.min(1, value / max));
  ctx.fillStyle = frac < 0.22 ? RED : col;
  if (frac > 0.01) { roundRect(ctx, x, y, Math.max(15, w * frac), 15, 7); ctx.fill(); }
  ctx.fillStyle = INK;
  ctx.font = '800 16px Georgia, serif';
  ctx.fillText(`${Math.round(value)}${suffix}`, x + w + 10, y + 14);
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function drawHud(ctx, state, w, h) {
  const { ship, letters } = state;
  // Title plate, top left, stamped at a slight angle like real post.
  ctx.save();
  panel(ctx, 16, 14, 308, 70);
  ctx.translate(30, 46); ctx.rotate(-0.018);
  ctx.fillStyle = INK;
  ctx.font = '900 27px Georgia, serif';
  ctx.fillText('DEAD LETTER ORBIT', 0, 0);
  ctx.fillStyle = AMBER;
  ctx.font = 'italic 600 14.5px Georgia, serif';
  ctx.fillText('the last mail tug · six letters, still cold', 2, 23);
  ctx.restore();

  // Resource gauges under the title, kept tight so planets stay visible.
  panel(ctx, 16, 92, 308, 116);
  gauge(ctx, 30, 118, 196, 'PROPELLANT', ship.propellant, 100, AMBER, '');
  gauge(ctx, 30, 156, 196, 'SCAN BATTERY', ship.battery, 100, TEAL, '');
  gauge(ctx, 30, 194, 196, 'HULL', ship.hull, 100, '#e8b7c8', '');

  // Cold clock and letter count, top centre.
  panel(ctx, w / 2 - 168, 14, 336, 70);
  ctx.textAlign = 'center';
  ctx.fillStyle = state.coldSeconds < 90 ? RED : INK;
  ctx.font = '900 34px Georgia, serif';
  ctx.fillText(`❄ ${formatClock(state.coldSeconds)}`, w / 2, 50);
  ctx.fillStyle = 'rgba(243,229,195,0.8)';
  ctx.font = '700 13.5px Georgia, serif';
  ctx.fillText(`LETTERS COLD · ${resolvedCount(letters)}/6 RESOLVED · SCORE ${state.score}`, w / 2, 72);
  ctx.textAlign = 'left';

  drawLedger(ctx, state, w, h);
  drawRouteCard(ctx, state, w, h);
  if (state.toast) drawToast(ctx, state.toast, w, h);
  if (state.mode === 'title') drawTitle(ctx, w, h);
  if (state.mode === 'end') drawEnd(ctx, state, w, h);
}

function drawLedger(ctx, state, w, h) {
  const lw = 300, x = w - lw - 16, y = 14, lh = Math.min(h - 140, 452);
  panel(ctx, x, y, lw, lh);
  ctx.fillStyle = AMBER;
  ctx.font = '900 19px Georgia, serif';
  ctx.fillText('✉ DELIVERY LEDGER', x + 20, y + 36);
  ctx.strokeStyle = 'rgba(242,181,68,0.5)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(x + 20, y + 50); ctx.lineTo(x + lw - 20, y + 50); ctx.stroke();

  // The manifest: who each letter is for, and where it thinks it is going.
  let ly = y + 82;
  ctx.font = '600 15.5px Georgia, serif';
  for (const letter of state.letters) {
    const done = letter.state === 'delivered' || letter.state === 'returned';
    ctx.fillStyle = done ? 'rgba(87,199,184,0.95)' : INK;
    const mark = letter.state === 'delivered' ? '✓' : letter.state === 'returned' ? '↩'
      : letter.state === 'known' ? '?' : '·';
    ctx.fillText(`${mark} ${letter.to}`, x + 18, ly);
    ctx.fillStyle = 'rgba(243,229,195,0.62)';
    ctx.font = 'italic 600 12.5px Georgia, serif';
    const dest = state.colonyName(letter.dest);
    ctx.textAlign = 'right';
    ctx.fillText(done ? letter.state : `→ ${dest}`, x + lw - 16, ly);
    ctx.textAlign = 'left';
    ctx.font = '600 15.5px Georgia, serif';
    ly += 25;
  }

  // Log of finds, newest last, like a real ledger fills up.
  ly += 8;
  ctx.strokeStyle = 'rgba(243,229,195,0.25)';
  ctx.beginPath(); ctx.moveTo(x + 20, ly - 14); ctx.lineTo(x + lw - 20, ly - 14); ctx.stroke();
  ctx.font = '600 14.5px Georgia, serif';
  const entries = state.ledger.slice(-6);
  for (const entry of entries) {
    if (ly > y + lh - 34) break;
    ctx.fillStyle = RED;
    ctx.font = '800 12px Georgia, serif';
    ctx.fillText(entry.stamp, x + 20, ly);
    ctx.fillStyle = 'rgba(243,229,195,0.92)';
    ctx.font = '600 14px Georgia, serif';
    ly = wrapText(ctx, entry.text, x + 20, ly + 19, lw - 40, 18, 2) + 12;
  }
}

function wrapText(ctx, text, x, y, maxW, lineH, maxLines) {
  const words = text.split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxW && line) {
      ctx.fillText(line, x, y); y += lineH; lines++;
      if (lines >= maxLines) return y;
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line && lines < maxLines) { ctx.fillText(line, x, y); y += lineH; }
  return y;
}

function drawRouteCard(ctx, state, w, h) {
  const plan = state.plan;
  const cw = 392, x = 16, y = h - 122;
  panel(ctx, x, y, cw, 104);
  ctx.fillStyle = AMBER;
  ctx.font = '900 16px Georgia, serif';
  ctx.fillText('PLOTTED ROUTE', x + 18, y + 30);
  ctx.fillStyle = INK;
  ctx.font = '700 19px Georgia, serif';
  if (plan) {
    const via = plan.via ? ` via ${plan.via.depot.name}` : '';
    ctx.fillText(`→ ${plan.target.name}${via}`, x + 18, y + 60);
    ctx.font = '600 15.5px Georgia, serif';
    ctx.fillStyle = plan.affordable || plan.via ? TEAL : RED;
    const burnText = plan.via
      ? `Direct burn ${plan.direct.burn} beats your tanks. Detour: ${plan.via.leg1.burn} + ${plan.via.leg2.burn}.`
      : plan.affordable
        ? `Burn ${plan.direct.burn} of ${Math.round(state.ship.propellant)} propellant · ${plan.spare} to spare for the brake.`
        : `Burn ${plan.direct.burn}, tanks hold ${Math.round(state.ship.propellant)}. Ride a wind lane or refuel.`;
    wrapText(ctx, burnText, x + 18, y + 86, cw - 36, 19, 2);
  } else {
    ctx.fillText('All letters resolved.', x + 18, y + 60);
  }
  // Controls strip, bottom centre.
  ctx.fillStyle = 'rgba(243,229,195,0.72)';
  ctx.font = '600 14.5px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('WASD / hold mouse — burn · X — brake · SPACE — scan · E — dock · TAB — re-plot · wheel — zoom · M — mute',
    w / 2, h - 18);
  ctx.textAlign = 'left';
}

function drawToast(ctx, toast, w, h) {
  const tw = Math.min(540, w - 80), x = (w - tw) / 2, y = h - 216;
  ctx.save();
  ctx.globalAlpha = toast.t > toast.ttl - 0.6 ? Math.max(0, (toast.ttl - toast.t) / 0.6) : 1;
  panel(ctx, x, y, tw, 92, 0.92);
  ctx.strokeStyle = AMBER; ctx.lineWidth = 2.6;
  roundRect(ctx, x, y, tw, 92, 14); ctx.stroke();
  ctx.fillStyle = AMBER;
  ctx.font = '900 23px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(toast.headline, w / 2, y + 38);
  ctx.fillStyle = INK;
  ctx.font = '600 15.5px Georgia, serif';
  wrapTextCentered(ctx, toast.detail, w / 2, y + 66, tw - 44, 20);
  ctx.restore();
  ctx.textAlign = 'left';
}

function wrapTextCentered(ctx, text, cx, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '';
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxW && line) {
      ctx.fillText(line, cx, y); y += lineH; line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) ctx.fillText(line, cx, y);
}

function drawTitle(ctx, w, h) {
  ctx.fillStyle = 'rgba(4,9,20,0.55)';
  ctx.fillRect(0, 0, w, h);
  const tw = Math.min(760, w - 60), x = (w - tw) / 2, y = h / 2 - 230;
  panel(ctx, x, y, tw, 460, 0.94);
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = '900 58px Georgia, serif';
  ctx.fillText('DEAD LETTER ORBIT', w / 2, y + 92);
  ctx.fillStyle = AMBER;
  ctx.font = 'italic 600 21px Georgia, serif';
  ctx.fillText('Six letters froze forty years ago. The colonies did not wait.', w / 2, y + 134);
  ctx.fillStyle = 'rgba(243,229,195,0.92)';
  ctx.font = '600 18.5px Georgia, serif';
  const lines = [
    'Scan a colony before you dock: the recipient may be home,',
    'may have moved on, or may be gone. Each answer redraws your route.',
    'Propellant is short, the letters are thawing, and the wind is free',
    'if you plan the leg to ride it.',
    '',
    'WASD / hold mouse — burn    X — brake    SPACE — scan    E — dock',
  ];
  lines.forEach((line, i) => ctx.fillText(line, w / 2, y + 196 + i * 34));
  ctx.fillStyle = RED;
  ctx.font = '900 27px Georgia, serif';
  ctx.fillText('PRESS ENTER — TAKE THE MAIL OUT', w / 2, y + 424);
  ctx.textAlign = 'left';
}

function drawEnd(ctx, state, w, h) {
  ctx.fillStyle = 'rgba(4,9,20,0.52)';
  ctx.fillRect(0, 0, w, h);
  const tw = Math.min(720, w - 60), x = (w - tw) / 2, y = h / 2 - 215;
  panel(ctx, x, y, tw, 430, 0.95);
  ctx.textAlign = 'center';
  ctx.save();
  ctx.translate(w / 2, y + 104); ctx.rotate(-0.05);
  ctx.strokeStyle = state.endWon ? TEAL : RED; ctx.lineWidth = 5;
  ctx.font = '900 46px Georgia, serif';
  const stamp = state.endWon ? 'ALL LETTERS HOME' : state.endStamp;
  const sw = ctx.measureText(stamp).width + 52;
  roundRect(ctx, -sw / 2, -52, sw, 88, 12); ctx.stroke();
  ctx.fillStyle = state.endWon ? TEAL : RED;
  ctx.fillText(stamp, 0, 10);
  ctx.restore();
  ctx.fillStyle = INK;
  ctx.font = '600 20px Georgia, serif';
  wrapTextCentered(ctx, state.endLine, w / 2, y + 196, tw - 90, 28);
  ctx.font = '900 30px Georgia, serif';
  ctx.fillStyle = AMBER;
  ctx.fillText(`SCORE ${state.score} · ${resolvedCount(state.letters)}/6 LETTERS RESOLVED`, w / 2, y + 292);
  ctx.fillStyle = 'rgba(243,229,195,0.85)';
  ctx.font = '700 18px Georgia, serif';
  ctx.fillText('PRESS R — ANOTHER SHIFT, ANOTHER SACK OF MAIL', w / 2, y + 356);
  ctx.textAlign = 'left';
}
