// The Kite Arm: eight colonies, six frozen letters, two fuel depots.
// Every recipient has a truth the player cannot see until a scan answers:
// still home, moved on (a forwarding address waits), or gone for good.

export const WORLD = { w: 3700, h: 2400 };

export const COLONIES = [
  { id: 'port-sable', name: 'Port Sable', kind: 'depot', x: 430, y: 1240, r: 78,
    body: '#d9a05b', shade: '#8a5a2b', band: '#f3e5c3', note: 'Home depot. Propellant, repairs, hot tea.' },
  { id: 'brine-hollow', name: 'Brine Hollow', kind: 'colony', x: 1080, y: 740, r: 98,
    body: '#3fa7a0', shade: '#1d5c63', band: '#bfe8d8', note: 'Salt flats and a tide that rings like a bell.' },
  { id: 'kestrel-yard', name: 'Kestrel Yard', kind: 'colony', x: 1680, y: 1260, r: 82,
    body: '#e0a83e', shade: '#96631c', band: '#ffe3a3', note: 'Shipyard cranes, mostly asleep since the war.' },
  { id: 'fenwick-ring', name: 'Fenwick Ring', kind: 'colony', x: 2380, y: 680, r: 112, ring: true,
    body: '#8d7fd6', shade: '#4c3f8f', band: '#d8d0ff', note: 'A ring of docks around a violet gas giant.' },
  { id: 'tallow-deep', name: 'Tallow Deep', kind: 'colony', x: 2080, y: 1780, r: 92,
    body: '#c96f4a', shade: '#74371f', band: '#f0c297', note: 'Wax mines. The lamps went out years ago.' },
  { id: 'saint-orra', name: 'Saint Orra', kind: 'colony', x: 2940, y: 1280, r: 104,
    body: '#e8b7c8', shade: '#9c5f7c', band: '#fff0e6', note: 'Chapel domes on a rose-coloured sea.' },
  { id: 'vesper-quay', name: 'Vesper Quay', kind: 'colony', x: 3300, y: 560, r: 86,
    body: '#5b8fd6', shade: '#2c4f86', band: '#cfe4ff', note: 'Evening market under a permanent aurora.' },
  { id: 'low-anthem', name: 'Low Anthem', kind: 'colony', x: 2820, y: 1980, r: 76,
    body: '#6fae6a', shade: '#38603a', band: '#d9efc2', note: 'Greenhouses that hum in B-flat.' },
  { id: 'cinder-post', name: 'Cinder Post', kind: 'depot', x: 1420, y: 1900, r: 64,
    body: '#b0563a', shade: '#66291a', band: '#ffb287', note: 'Fuel depot. The keeper charges in stories.' },
];

export function colonyById(id) {
  return COLONIES.find((c) => c.id === id);
}

// Six letters in the cold hold. `truth` stays hidden until scanned.
export function freshLetters() {
  return [
    { id: 'L1', to: 'Mara Venn', dest: 'brine-hollow', truth: 'home', state: 'sealed',
      line: 'Her brother finally wrote back.' },
    { id: 'L2', to: 'Ivo Kestrel', dest: 'kestrel-yard', truth: 'moved', forward: 'fenwick-ring', state: 'sealed',
      line: 'A deed to a dock he no longer owns.' },
    { id: 'L3', to: 'Old Tallow', dest: 'tallow-deep', truth: 'gone', state: 'sealed',
      line: 'Forty years late, and counting.' },
    { id: 'L4', to: 'Sister Orra', dest: 'saint-orra', truth: 'home', state: 'sealed',
      line: 'A seed packet, still cold, still viable.' },
    { id: 'L5', to: 'June Vesper', dest: 'vesper-quay', truth: 'moved', forward: 'saint-orra', state: 'sealed',
      line: 'She left no address. The quay kept one anyway.' },
    { id: 'L6', to: 'The Anthem Choir', dest: 'low-anthem', truth: 'home', state: 'sealed',
      line: 'Sheet music for a song nobody has heard.' },
  ];
}

// Asteroid belts: cheap to cross slowly, expensive to cross fast.
export function asteroidBelts() {
  const rocks = [];
  let seed = 1234567;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const belt = (cx, cy, rx, ry, n) => {
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, d = 0.55 + rnd() * 0.55;
      rocks.push({ x: cx + Math.cos(a) * rx * d, y: cy + Math.sin(a) * ry * d,
        r: 9 + rnd() * 22, spin: rnd() * 6.28, shape: 5 + Math.floor(rnd() * 3) });
    }
  };
  belt(1420, 980, 330, 190, 46);   // between Brine Hollow and Kestrel Yard
  belt(2520, 1560, 380, 210, 52);  // the long way to Saint Orra
  belt(760, 1720, 300, 180, 34);   // below Port Sable
  return rocks;
}

// Solar-wind lanes: ride one and the burn is nearly free; fight one and it is not.
export const WIND_LANES = [
  { x1: 500, y1: 900, x2: 2250, y2: 520, push: 26, label: 'Trade wind →' },
  { x1: 3300, y1: 900, x2: 1900, y2: 2050, push: 22, label: '← Return current' },
];

export function windAt(x, y) {
  let wx = 0, wy = 0;
  for (const lane of WIND_LANES) {
    const dx = lane.x2 - lane.x1, dy = lane.y2 - lane.y1;
    const len2 = dx * dx + dy * dy;
    const t = Math.max(0, Math.min(1, ((x - lane.x1) * dx + (y - lane.y1) * dy) / len2));
    const px = lane.x1 + dx * t, py = lane.y1 + dy * t;
    const dist = Math.hypot(x - px, y - py);
    if (dist < 190) {
      const f = (1 - dist / 190) * lane.push;
      const len = Math.sqrt(len2);
      wx += (dx / len) * f; wy += (dy / len) * f;
    }
  }
  return { x: wx, y: wy };
}
