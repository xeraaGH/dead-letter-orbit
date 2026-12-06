// Dead Letter Orbit: pilot the last mail tug across the Kite Arm.
// Scan before you dock, plot the burn before you light it, and get six
// cryo-frozen letters home before the cold clock runs out.

import { COLONIES, colonyById, freshLetters, asteroidBelts } from './world-data.js';
import { freshShip, stepShip, collideShip } from './ship-physics.js';
import { planRoute, suggestedTarget } from './route-planner.js';
import { nearestColony, scanColony, dockAt, resolvedCount, SCAN_RANGE } from './scan-and-delivery.js';
import { drawBackdrop, drawWindLanes, drawRoute, drawColony, drawRocks, drawShip, drawScanPulse, drawStamps } from './render-space.js';
import { drawHud } from './render-hud.js';
import { createInput } from './input-controls.js';
import { stageShot } from './shot-scenes.js';
import * as sfx from './audio-post.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function freshState() {
  return {
    mode: 'title',
    ship: freshShip(),
    letters: freshLetters(),
    colonies: COLONIES,
    rocks: asteroidBelts(),
    ledger: [{ stamp: 'MANIFEST', text: 'Six letters out of Port Sable. Cold hold sealed at -40°. Nobody promised the addresses still work.' }],
    postmarked: new Set(),
    stamps: [],
    particles: [],
    score: 0,
    coldSeconds: 480,
    cam: { x: 760, y: 1080, zoom: 0.72 },
    targetId: 'brine-hollow',
    plan: null,
    toast: null,
    scanPulse: null,
    trauma: 0,
    hitStop: 0,
    time: 0,
    frozen: false,
    endWon: false,
    endStamp: '',
    endLine: '',
    colonyName: (id) => colonyById(id).name,
  };
}

let state = freshState();
const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(state, shot);

function say(headline, detail, ttl = 5.5) {
  state.toast = { headline, detail, t: 0, ttl };
  statusEl.textContent = `${headline}. ${detail}`;
}

function refreshPlan() {
  if (!state.targetId || resolvedCount(state.letters) === 6) {
    state.targetId = suggestedTarget(state.ship, state.letters);
  }
  state.plan = state.targetId ? planRoute(state.ship, state.targetId, state.colonies) : null;
}
refreshPlan();

function endShift(won, stamp, line) {
  state.mode = 'end';
  state.endWon = won;
  state.endStamp = stamp;
  state.endLine = line;
  if (won) { state.score += Math.round(state.coldSeconds) * 2; sfx.soundWin(); }
  statusEl.textContent = `${stamp}. ${line}`;
}

const input = createInput(canvas, {
  onScan() {
    if (state.mode !== 'play') return;
    const near = nearestColony(state.ship, state.colonies, SCAN_RANGE);
    if (!near) {
      say('Nothing in scan range', `Get within ${SCAN_RANGE} of a colony and the dish can hear it.`);
      return;
    }
    const result = scanColony(state, near.colony);
    state.postmarked.add(near.colony.id);
    sfx.soundScan();
    say(result.headline, result.detail);
    refreshPlan();
  },
  onDock() {
    if (state.mode !== 'play') return;
    const near = nearestColony(state.ship, state.colonies, 130);
    if (!near) {
      say('No dock in reach', 'Slide up to a colony rim, slow, and press E.');
      return;
    }
    const result = dockAt(state, near.colony);
    state.postmarked.add(near.colony.id);
    if (result.ok) {
      state.hitStop = 0.09;
      if (near.colony.kind === 'depot' && result.headline.includes('tanks')) sfx.soundDepot();
      else if (result.headline.startsWith('Re-addressed')) sfx.soundForward();
      else sfx.soundStamp();
    }
    say(result.headline, result.detail);
    state.targetId = suggestedTarget(state.ship, state.letters);
    refreshPlan();
    if (resolvedCount(state.letters) === 6) {
      endShift(true, 'ALL LETTERS HOME',
        'Five signed for, one left at a buoy with forty years of weather on it. The cold hold is empty and the tea at Port Sable is still hot.');
    }
  },
  onReplot() {
    if (state.mode !== 'play') return;
    const ids = state.colonies.map((c) => c.id);
    const next = ids[(ids.indexOf(state.targetId) + 1) % ids.length];
    state.targetId = next;
    refreshPlan();
    say(`Plotted: ${colonyById(next).name}`, 'TAB cycles every colony and depot. Click one to plot it directly.', 3);
  },
  onMute() { say(sfx.toggleMute() ? 'Sound off' : 'Sound on', 'The tug hums either way.', 2); },
  onConfirm() {
    if (state.mode === 'title') {
      state.mode = 'play';
      say('Mail is out', 'Brine Hollow first. Scan Mara Venn before you dock — forty years is a long time.');
    }
  },
  onRestart() {
    if (state.mode === 'end') {
      state = freshState();
      state.mode = 'play';
      refreshPlan();
      say('Another shift', 'Six more letters, same cold hold. Port Sable waves you off.');
    }
  },
  onPointerDown(px, py) {
    if (state.mode === 'title') { this.onConfirm(); return; }
    if (state.mode !== 'play') return;
    const world = screenToWorld(px, py);
    const near = nearestColony({ x: world.x, y: world.y }, state.colonies, 60);
    if (near) {
      state.targetId = near.colony.id;
      refreshPlan();
      say(`Plotted: ${near.colony.name}`, near.colony.note, 3.5);
    }
  },
  onZoom(factor) {
    state.cam.zoom = Math.max(0.42, Math.min(1.5, state.cam.zoom * factor));
  },
});

function screenToWorld(px, py) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  return {
    x: state.cam.x + (px - w / 2) / state.cam.zoom,
    y: state.cam.y + (py - h / 2) / state.cam.zoom,
  };
}

function spawnExhaust(dt) {
  const ship = state.ship;
  if (!ship.burning && !ship.braking) return;
  const back = ship.burning ? ship.angle + Math.PI : ship.angle;
  const ox = ship.x + Math.cos(back) * 36, oy = ship.y + Math.sin(back) * 36;
  for (let i = 0; i < Math.ceil(dt * 90); i++) {
    const spread = (Math.random() - 0.5) * 0.55;
    const speed = 130 + Math.random() * 150;
    state.particles.push({
      x: ox, y: oy,
      vx: Math.cos(back + spread) * speed + ship.vx * 0.4,
      vy: Math.sin(back + spread) * speed + ship.vy * 0.4,
      r: 3 + Math.random() * 6,
      life: 0.55 + Math.random() * 0.4,
      col: ship.braking ? '#57c7b8' : (Math.random() < 0.4 ? '#f2b544' : '#e4573d'),
    });
  }
}

function step(dt) {
  state.time += dt;
  if (state.toast) {
    state.toast.t += dt;
    if (state.toast.t > state.toast.ttl) state.toast = null;
  }
  if (state.scanPulse) {
    state.scanPulse.t += dt;
    if (state.scanPulse.t > 1.6) state.scanPulse = null;
  }
  for (const s of state.stamps) s.t += dt;
  state.stamps = state.stamps.filter((s) => s.t < 3.6);
  for (const p of state.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 1.5;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  state.trauma = Math.max(0, state.trauma - dt * 1.6);

  if (state.mode !== 'play' || state.frozen) {
    if (state.frozen) spawnExhaust(dt);
    return;
  }

  state.coldSeconds -= dt;
  if (state.coldSeconds <= 0) {
    endShift(false, 'THE LETTERS THAWED',
      'Warm paper, ruined ink. Whatever those six people needed to say, the cold kept it as long as it could.');
    return;
  }

  const cursorWorld = screenToWorld(input.mouse.x, input.mouse.y);
  const events = [];
  stepShip(state.ship, input.poll(cursorWorld), dt, events);
  collideShip(state.ship, state.colonies, state.rocks, events);
  spawnExhaust(dt);

  for (const ev of events) {
    if (ev.type === 'scrape') {
      state.trauma = Math.min(1, state.trauma + (ev.hard ? 0.65 : 0.35));
      sfx.soundScrape();
      say('Hull scrape', `Hull at ${Math.round(state.ship.hull)}. The letters felt that one.`, 3);
    }
    if (ev.type === 'stranded') {
      endShift(false, 'ADRIFT WITH THE MAIL',
        'Tanks dry, drift dying. Somewhere out there a depot keeper is putting the kettle on for a tug that is not coming.');
    }
  }
  if (state.ship.hull <= 0) {
    endShift(false, 'THE TUG BROKE UP',
      'The cold hold held. The tug did not. Six letters are still out there, frozen, patient, addressed.');
    return;
  }

  // Camera leads the drift a little, so braking room stays on screen.
  const lead = 0.55;
  const wantX = state.ship.x + state.ship.vx * lead;
  const wantY = state.ship.y + state.ship.vy * lead;
  state.cam.x += (wantX - state.cam.x) * Math.min(1, dt * 2.4);
  state.cam.y += (wantY - state.cam.y) * Math.min(1, dt * 2.4);
  refreshPlan();
}

function draw() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  drawBackdrop(ctx, state.cam, w, h, state.time);

  ctx.save();
  const shake = state.trauma * state.trauma * 16;
  const sx = (Math.random() - 0.5) * shake, sy = (Math.random() - 0.5) * shake;
  ctx.translate(w / 2 + sx, h / 2 + sy);
  ctx.scale(state.cam.zoom, state.cam.zoom);
  ctx.translate(-state.cam.x, -state.cam.y);

  drawWindLanes(ctx, state.time);
  drawRoute(ctx, state.ship, state.plan, state.time);
  drawRocks(ctx, state.rocks, state.time);
  for (const colony of state.colonies) drawColony(ctx, colony, state, state.time);
  drawScanPulse(ctx, state.scanPulse);
  drawShip(ctx, state.ship, state.time, state.particles);
  drawStamps(ctx, state.stamps);
  ctx.restore();

  drawHud(ctx, state, w, h);
}

let last = performance.now();
function frame(now) {
  let dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (state.hitStop > 0) { state.hitStop -= dt; dt *= 0.12; }
  step(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
