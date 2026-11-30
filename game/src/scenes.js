import { createChartedSea, windAt, discoverNearby, distance } from './world.js';
import { createPlayerShip, updateSailing } from './ships.js';
import { createEnemyFleet, updateNavalCombat } from './combat.js';
import { collectSeaLoot } from './trade.js';

export function createVoyage(seed) {
  return {
    world: createChartedSea(seed), ship: createPlayerShip(), enemies: createEnemyFleet(),
    time: 0, tick: 0, wind: windAt(0), shells: [], splashes: [], loot: [],
    discovered: [0], log: ['A GLASS RELIC. THREE PORTS. ONE OPEN SEA.', 'DELIVER A RELIC TO THE GLASS VAULT.'],
    aim: { x: 1000, y: 1200, range: 450, ready: true },
    notice: 'W/S SAILS   A/D HELM   MOUSE AIM   SPACE FIRE',
    panel: null, port: null, flash: 0, shake: 0, profit: 0, treasureCount: 0,
    reward: null, victory: false, defeat: false, paused: false,
    chapter: 'sailing', destination: null,
  };
}

export function updateVoyage(state, input, dt) {
  if (state.paused || state.panel || state.defeat || state.victory) return;
  state.time += dt;
  state.tick++;
  state.wind = windAt(state.time);
  updateSailing(state, input, dt);
  updateNavalCombat(state, dt);
  discoverNearby(state);
  collectSeaLoot(state);
  if (state.reward) {
    state.reward.time -= dt;
    if (state.reward.time < 0) state.reward = null;
  }
  const threat = state.enemies.find(enemy => enemy.alive && distance(state.ship, enemy) < 550);
  state.chapter = threat ? 'broadside' : 'sailing';
  if (state.log.length > 5) state.log.length = 5;
}

// Every still is a playable voyage state. Enter resumes the same simulation.
export function createScene(name = 'broadside') {
  const state = createVoyage(172903);
  state.paused = true;
  state.chapter = name;
  state.time = 124;
  state.wind = { angle: -0.65, strength: 0.84 };
  state.discovered = [0, 1, 3, 4];
  state.ship.x = 1010;
  state.ship.y = 1110;
  state.ship.heading = -0.1;
  state.ship.speed = 72;
  state.ship.gold = 624;
  state.ship.hull = 87;
  state.ship.cargo = { spice: 6, silk: 3, powder: 14, relic: 0 };
  state.enemies[0] = { ...state.enemies[0], x: 1380, y: 880, heading: 2.8, hull: 56 };
  state.enemies[1].x = 1660;
  state.enemies[1].y = 320;
  state.log = ['ASHEN CROWN: 370 YARDS OFF STARBOARD.', 'PORT PRICES: SPICE 18 > 39 GOLD.', 'A RELIC WILL OPEN THE GLASS VAULT.'];
  if (name === 'broadside') {
    state.aim = { x: 1380, y: 880, range: 436, ready: true };
    state.ship.reload = 1.8;
    state.flash = 0.22;
    for (let i = -1; i <= 1; i++) state.shells.push({ from: { x: 1010 + i * 18, y: 1110 }, to: { x: 1380 + i * 18, y: 880 }, age: 0.8 + i * 0.1, flight: 1.5, friendly: true, damage: 27 });
    state.splashes.push({ x: 1400, y: 900, age: 0.45, hit: true });
    state.notice = 'BROADSIDE AWAY! KEEP THE WIND. BREAK THEIR LINE.';
  } else if (name === 'chart') {
    state.panel = 'chart';
    state.ship.x = 950;
    state.ship.y = 1160;
    state.notice = 'CHOOSE YOUR COURSE. CLICK THE CHART TO SET A WAYPOINT.';
  } else if (name === 'port') {
    state.ship.x = 660;
    state.ship.y = 1560;
    state.ship.speed = 0;
    state.ship.sail = 0.3;
    state.panel = 'port';
    state.port = 'lantern';
    state.notice = 'LANTERN QUAY: SPICE IS CHEAP. THE NORTH PAYS DOUBLE.';
  } else if (name === 'treasure') {
    state.ship.x = 1840;
    state.ship.y = 1560;
    state.ship.gold = 1244;
    state.ship.cargo.relic = 1;
    state.ship.kills = 2;
    state.treasureCount = 3;
    state.reward = { gold: 300, relic: true, time: 5 };
    state.panel = 'treasure';
    state.notice = 'THE GLASS RELIC IS YOURS. MAKE FOR THE VAULT.';
    state.enemies[0].alive = false;
    state.loot.push({ x: 1900, y: 1470, coins: 300, relic: true, found: true });
  }
  return state;
}

export const SCREENSHOT_SCENES = [
  { file: '01-broadside.png', scene: 'broadside', caption: 'Sailing, enemy horizon, crew and three cannon arcs' },
  { file: '02-charted-sea.png', scene: 'chart', caption: 'Navigation, changing wind and three-way trade routes' },
  { file: '03-lantern-quay.png', scene: 'port', caption: 'Port trading, cargo capacity and crew stations' },
  { file: '04-glass-relic.png', scene: 'treasure', caption: 'Enemy wreck, treasure recovery and the final voyage objective' },
];
