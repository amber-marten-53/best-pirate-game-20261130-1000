// BRASSWAKE — a seed-locked archipelago, not a painted backdrop.
export const WORLD_SEED = 172903;
export const SEA_SIZE = 2400;
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const angleDelta = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function createChartedSea(seed = WORLD_SEED) {
  const random = seededRandom(seed);
  const islands = [
    { x: 390, y: 1580, radius: 180, name: 'LANTERN QUAY', port: 'lantern' },
    { x: 1630, y: 570, radius: 170, name: 'CINDER MARKET', port: 'cinder' },
    { x: 1820, y: 1810, radius: 160, name: 'THE GLASS VAULT', port: 'vault' },
    { x: 620, y: 480, radius: 140, name: 'WHISTLE REEF' },
    { x: 1310, y: 1320, radius: 125, name: 'CINDER BANKS' },
    { x: 2100, y: 1050, radius: 110, name: 'NEEDLE ROCK' },
    { x: 920, y: 2080, radius: 120, name: 'THE LOST BELLS' },
  ].map((island, index) => ({
    ...island, index,
    coast: Array.from({ length: 18 }, (_, i) => {
      const a = i * Math.PI / 9;
      const r = island.radius * (0.7 + random() * 0.38);
      return { x: Math.cos(a) * r, y: Math.sin(a) * r };
    }),
  }));
  return {
    seed, size: SEA_SIZE, islands,
    routes: [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5]],
    treasures: [
      { x: 800, y: 700, coins: 160, found: false, name: 'BELLKEEPER CACHE' },
      { x: 1450, y: 1930, coins: 220, found: false, name: 'SUNKEN PAYROLL' },
      { x: 2020, y: 1450, coins: 180, found: false, name: 'AMBER LOCKBOX' },
    ],
    shoals: Array.from({ length: 13 }, () => ({ x: 180 + random() * 2020, y: 180 + random() * 2020, r: 25 + random() * 45 })),
  };
}

export function windAt(time) {
  return { angle: -0.65 + Math.sin(time * 0.025) * 0.7, strength: 0.76 + Math.sin(time * 0.06) * 0.14 };
}

export function nearestPort(world, ship) {
  const ports = world.islands.filter(island => island.port);
  return ports.reduce((near, port) => distance(ship, port) < distance(ship, near) ? port : near, ports[0]);
}

export function seaDepthAt(world, point) {
  let depth = 1;
  for (const island of world.islands) {
    depth = Math.min(depth, clamp((distance(point, island) - island.radius * 0.67) / 150, 0, 1));
  }
  return depth;
}

export function discoverNearby(state) {
  for (const island of state.world.islands) {
    if (distance(state.ship, island) < 500 && !state.discovered.includes(island.index)) {
      state.discovered.push(island.index);
      state.log.unshift(`CHARTED: ${island.name}`);
      state.log.length = Math.min(5, state.log.length);
    }
  }
}
