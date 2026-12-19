// The Lantern Archipelago: deterministic islands, towns, rings and runways.
// Same seed, same sea — so a route can be learned like a real mail run.

export function makeRng(seed) {
  let s = (seed * 2654435761) >>> 0;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

const ISLAND_NAMES = [
  'Emberwick', 'Gullrest', 'Saltmarsh', 'Kitefall', 'Brinewatch', 'Owlharbour',
  'Clocktide', 'Puffin Rock', 'Tidepool', 'Lantern Cay', 'Moth Island', 'Bell Shoal',
];

export function buildArchipelago(seed) {
  const rng = makeRng(seed);
  const islands = [];
  for (let i = 0; i < 26; i++) {
    const angle = (i / 26) * Math.PI * 2 + rng() * 0.5;
    const dist = 500 + rng() * 5200;
    const x = Math.cos(angle) * dist + (rng() - 0.5) * 900;
    const y = Math.sin(angle) * dist + (rng() - 0.5) * 900;
    const r = 260 + rng() * 620;
    const peaks = [];
    const peakCount = 1 + Math.floor(rng() * 3);
    for (let p = 0; p < peakCount; p++) {
      peaks.push({
        dx: (rng() - 0.5) * r * 0.9,
        dy: (rng() - 0.5) * r * 0.9,
        h: 90 + rng() * 340,
        w: r * (0.35 + rng() * 0.4),
      });
    }
    const houses = [];
    const houseCount = 6 + Math.floor(rng() * 16);
    for (let h = 0; h < houseCount; h++) {
      const ha = rng() * Math.PI * 2;
      const hd = rng() * r * 0.62;
      houses.push({ dx: Math.cos(ha) * hd, dy: Math.sin(ha) * hd, lit: rng() > 0.35, roof: rng() });
    }
    islands.push({
      x, y, r, peaks, houses,
      name: ISLAND_NAMES[i % ISLAND_NAMES.length],
      green: 0.35 + rng() * 0.4,
      lighthouse: i % 5 === 0,
      palms: Math.floor(rng() * 14),
    });
  }
  // Home and destination fields sit on their own friendly islands.
  islands[0] = { ...islands[0], x: 0, y: -2600, r: 720, name: 'Emberwick', lighthouse: true };
  islands[1] = { ...islands[1], x: 900, y: 2600, r: 680, name: 'Destination', lighthouse: true };
  return islands;
}

export function terrainHeight(islands, x, y) {
  let best = 0;
  for (const isl of islands) {
    const dx = x - isl.x;
    const dy = y - isl.y;
    const d2 = dx * dx + dy * dy;
    if (d2 > isl.r * isl.r * 1.44) continue;
    const d = Math.sqrt(d2);
    let h = Math.max(0, (1 - d / isl.r)) * 60;
    for (const peak of isl.peaks) {
      const pdx = x - (isl.x + peak.dx);
      const pdy = y - (isl.y + peak.dy);
      const pd = Math.sqrt(pdx * pdx + pdy * pdy);
      if (pd < peak.w) h = Math.max(h, peak.h * (1 - pd / peak.w));
    }
    if (h > best) best = h;
  }
  return best;
}

export function buildRouteObjects(route, seed) {
  const rng = makeRng(seed * 97 + route.id * 131);
  const rings = [];
  for (let i = 0; i < route.rings; i++) {
    const t = (i + 1) / (route.rings + 1);
    rings.push({
      x: Math.sin(t * Math.PI * (1.4 + route.id * 0.12)) * (700 + route.id * 60) + (rng() - 0.5) * 300,
      y: -2600 + t * 5200,
      alt: 260 + Math.sin(t * Math.PI * 2.2) * 150 + rng() * 90,
      r: 95 - Math.min(30, route.id * 3),
      hit: false,
      missed: false,
    });
  }
  const drops = [];
  for (let i = 0; i < route.drops; i++) {
    const t = 0.3 + (i * 0.55) / Math.max(1, route.drops);
    drops.push({
      x: Math.cos(t * Math.PI * 2) * 650 + (rng() - 0.5) * 240,
      y: -2600 + t * 5200 + 260,
      r: 230,
      done: false,
      label: route.cargo[i] || 'letters',
    });
  }
  const runway = { x: 900, y: 2600, heading: 0, length: 900, width: 90 };
  const birds = [];
  for (let i = 0; i < 14; i++) {
    birds.push({
      x: (rng() - 0.5) * 2600,
      y: -2400 + rng() * 4800,
      alt: 180 + rng() * 320,
      phase: rng() * Math.PI * 2,
      speed: 14 + rng() * 16,
    });
  }
  const boats = [];
  for (let i = 0; i < 10; i++) {
    boats.push({
      x: (rng() - 0.5) * 4200,
      y: -2800 + rng() * 5600,
      heading: rng() * Math.PI * 2,
      sail: rng(),
    });
  }
  const clouds = [];
  for (let i = 0; i < 34; i++) {
    clouds.push({
      x: (rng() - 0.5) * 5200,
      y: -3000 + rng() * 6200,
      alt: 520 + rng() * 420,
      w: 240 + rng() * 520,
      puff: 0.5 + rng() * 0.8,
    });
  }
  return { rings, drops, runway, birds, boats, clouds };
}

export function bearingTo(fromX, fromY, toX, toY) {
  const deg = Math.atan2(toX - fromX, toY - fromY) * 180 / Math.PI;
  return (deg + 360) % 360;
}

export function distance2d(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}
