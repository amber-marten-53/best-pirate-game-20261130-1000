import { clamp, angleDelta, seaDepthAt } from './world.js';

export function createPlayerShip() {
  return {
    name: 'THE WAYWARD FINCH', x: 700, y: 1500, heading: -0.7,
    speed: 0, sail: 1, hull: 100, maxHull: 100, gold: 240,
    crew: { helm: 4, guns: 6, rigging: 4 },
    cargo: { spice: 4, silk: 0, powder: 18, relic: 0 },
    capacity: 30, reload: 0, wake: [], shotsFired: 0, kills: 0,
  };
}

export function cargoWeight(ship) {
  return ship.cargo.spice * 2 + ship.cargo.silk * 2 + ship.cargo.relic * 3 + ship.cargo.powder * 0.2;
}

export function sailingPerformance(ship, wind) {
  const pointOfSail = Math.abs(angleDelta(ship.heading, wind.angle));
  const windDrive = 0.23 + 0.77 * Math.sin(Math.min(Math.PI, pointOfSail + 0.35) / 2);
  const load = clamp(1 - cargoWeight(ship) / 90, 0.48, 1);
  const rigging = 0.75 + ship.crew.rigging * 0.06;
  return 115 * wind.strength * windDrive * load * rigging * ship.sail;
}

export function updateSailing(state, input, dt) {
  const ship = state.ship;
  const steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  ship.heading += steer * dt * (0.6 + ship.crew.helm * 0.12);
  if (input.up) ship.sail = clamp(ship.sail + dt * 0.4, 0, 1);
  if (input.down) ship.sail = clamp(ship.sail - dt * 0.7, 0, 1);
  if (input.destination) {
    const desired = Math.atan2(input.destination.y - ship.y, input.destination.x - ship.x);
    ship.heading += clamp(angleDelta(desired, ship.heading), -dt * 0.7, dt * 0.7);
  }
  const target = sailingPerformance(ship, state.wind);
  ship.speed += (target - ship.speed) * Math.min(1, dt * 1.8);
  const old = { x: ship.x, y: ship.y };
  ship.x = clamp(ship.x + Math.cos(ship.heading) * ship.speed * dt, 25, 2375);
  ship.y = clamp(ship.y + Math.sin(ship.heading) * ship.speed * dt, 25, 2375);
  if (seaDepthAt(state.world, ship) < 0.15) {
    ship.x = old.x;
    ship.y = old.y;
    ship.speed *= 0.6;
    ship.heading += dt * 0.25;
    ship.hull = Math.max(1, ship.hull - dt * 1.5);
    state.notice = 'SHOAL WATER! STEER AWAY FROM THE COAST.';
  }
  if (state.tick % 8 === 0) {
    ship.wake.push(old);
    if (ship.wake.length > 25) ship.wake.shift();
  }
  ship.reload = Math.max(0, ship.reload - dt);
}

export function reassignCrew(ship, station) {
  const stations = ['helm', 'guns', 'rigging'];
  const donor = stations.filter(s => s !== station).sort((a, b) => ship.crew[b] - ship.crew[a])[0];
  if (ship.crew[donor] > 1) {
    ship.crew[donor]--;
    ship.crew[station]++;
  }
}
