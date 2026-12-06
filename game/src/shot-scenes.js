// Staged moments for the dossier screenshots: real game state, posed
// mid-shift so each frame shows the job at its most complete.

import { colonyById } from './world-data.js';

export function stageShot(state, shot) {
  if (!shot) return;
  state.mode = 'play';
  if (shot === 'cover') stageCover(state);
  else if (shot === 'scan') stageScan(state);
  else if (shot === 'route') stageRoute(state);
  else if (shot === 'end') stageEnd(state);
}

function mark(state, letterId, patch) {
  Object.assign(state.letters.find((l) => l.id === letterId), patch);
}

// Cover: mid-burn between Kestrel Yard and the Fenwick Ring, scan ring
// still open, route plotted, ledger already carrying two stamps.
function stageCover(state) {
  mark(state, 'L1', { state: 'delivered' });
  mark(state, 'L2', { state: 'known', dest: 'fenwick-ring', truth: 'home' });
  state.postmarked.add('brine-hollow').add('kestrel-yard');
  state.score = 760;
  state.coldSeconds = 312;
  Object.assign(state.ship, {
    x: 1760, y: 1040, vx: 150, vy: -96, angle: -0.57,
    propellant: 63, battery: 71, hull: 92, burning: true,
  });
  state.cam = { x: 1900, y: 1060, zoom: 0.52 };
  state.targetId = 'fenwick-ring';
  state.scanPulse = { x: 1680, y: 1260, t: 0.22 };
  state.ledger = [
    { stamp: 'DELIVERED', text: 'Mara Venn, Brine Hollow. Signed with a shaking hand. +348' },
    { stamp: 'MOVED', text: 'Ivo Kestrel left Kestrel Yard. Forwarding address: Fenwick Ring.' },
    { stamp: 'FORWARDED', text: "Ivo Kestrel's letter re-addressed to Fenwick Ring. The route just changed." },
  ];
  state.toast = {
    headline: 'Ivo Kestrel moved on',
    detail: 'The quay kept a forwarding address: Fenwick Ring. That leg is on you now.',
    t: 0, ttl: 99,
  };
  state.frozen = true;
}

// Scan: braking into Tallow Deep as the answer comes back wrong.
function stageScan(state) {
  mark(state, 'L1', { state: 'delivered' });
  mark(state, 'L2', { state: 'delivered', dest: 'fenwick-ring', truth: 'home' });
  mark(state, 'L3', { state: 'known' });
  state.postmarked.add('brine-hollow').add('fenwick-ring').add('tallow-deep');
  state.score = 1240;
  state.coldSeconds = 238;
  Object.assign(state.ship, {
    x: 1780, y: 1620, vx: 96, vy: 52, angle: 0.5,
    propellant: 41, battery: 38, hull: 84, braking: true,
  });
  state.cam = { x: 1980, y: 1700, zoom: 0.92 };
  state.targetId = 'tallow-deep';
  state.scanPulse = { x: 2080, y: 1780, t: 0.35 };
  state.ledger = [
    { stamp: 'DELIVERED', text: 'Mara Venn, Brine Hollow. Signed with a shaking hand. +348' },
    { stamp: 'DELIVERED', text: 'Ivo Kestrel, Fenwick Ring. He laughed, then cried a little. +412' },
    { stamp: 'GONE', text: 'Old Tallow is gone. Tallow Deep keeps a memorial buoy for the unclaimed.' },
  ];
  state.toast = {
    headline: 'Old Tallow is gone',
    detail: 'No forwarding address. Dock and stamp it RETURN TO SENDER, or leave it at the buoy.',
    t: 0, ttl: 99,
  };
  state.frozen = true;
}

// Route: tanks short for Saint Orra, planner offering the depot detour.
function stageRoute(state) {
  mark(state, 'L1', { state: 'delivered' });
  mark(state, 'L2', { state: 'delivered', dest: 'fenwick-ring', truth: 'home' });
  mark(state, 'L3', { state: 'returned' });
  mark(state, 'L5', { state: 'known', dest: 'saint-orra', truth: 'home' });
  state.postmarked.add('brine-hollow').add('fenwick-ring').add('tallow-deep').add('vesper-quay');
  state.score = 1780;
  state.coldSeconds = 164;
  Object.assign(state.ship, {
    x: 1760, y: 1700, vx: 60, vy: 18, angle: 0.29,
    propellant: 23, battery: 66, hull: 78, burning: true,
  });
  state.cam = { x: 2280, y: 1550, zoom: 0.46 };
  state.targetId = 'saint-orra';
  state.ledger = [
    { stamp: 'RETURNED', text: "Old Tallow's letter stamped and left at the Tallow Deep buoy." },
    { stamp: 'MOVED', text: 'June Vesper left Vesper Quay. Forwarding address: Saint Orra.' },
    { stamp: 'SCAN', text: 'Tanks at 23. Saint Orra direct is a burn the tug cannot pay.' },
  ];
  state.toast = {
    headline: 'Tanks short for Saint Orra',
    detail: 'Cinder Post is behind you and cheap. The wind lane east is free, if you dare the belt.',
    t: 0, ttl: 99,
  };
  state.frozen = true;
}

// End: the sack is empty, the stamp comes down one last time.
function stageEnd(state) {
  mark(state, 'L1', { state: 'delivered' });
  mark(state, 'L2', { state: 'delivered', dest: 'fenwick-ring', truth: 'home' });
  mark(state, 'L3', { state: 'returned' });
  mark(state, 'L4', { state: 'delivered' });
  mark(state, 'L5', { state: 'delivered', dest: 'saint-orra', truth: 'home' });
  mark(state, 'L6', { state: 'delivered' });
  for (const c of ['brine-hollow', 'fenwick-ring', 'tallow-deep', 'saint-orra', 'low-anthem']) {
    state.postmarked.add(c);
  }
  state.score = 2640;
  state.coldSeconds = 97;
  Object.assign(state.ship, {
    x: 2620, y: 1120, vx: 34, vy: 10, angle: 0.28,
    propellant: 18, battery: 54, hull: 71,
  });
  state.cam = { x: 2790, y: 1220, zoom: 0.72 };
  state.targetId = null;
  state.mode = 'end';
  state.endWon = true;
  state.endStamp = 'ALL LETTERS HOME';
  state.endLine = 'Five signed for, one left at a buoy with forty years of weather on it. The cold hold is empty and the tea at Port Sable is still hot.';
  state.ledger = [
    { stamp: 'DELIVERED', text: 'Sister Orra, Saint Orra. The seed packet went straight into soil. +402' },
    { stamp: 'DELIVERED', text: 'June Vesper, Saint Orra. Forwarded twice, home at last. +388' },
    { stamp: 'DELIVERED', text: 'The Anthem Choir, Low Anthem. They sang the first page back. +356' },
  ];
  state.stamps.push({ x: colonyById('saint-orra').x, y: colonyById('saint-orra').y, text: 'DELIVERED', t: 0.4 });
  state.frozen = true;
}
