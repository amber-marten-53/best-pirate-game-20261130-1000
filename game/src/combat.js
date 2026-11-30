import { clamp, distance, angleDelta } from './world.js';

export function createEnemyFleet() {
  return [
    { id: 1, name: 'ASHEN CROWN', kind: 'brig', x: 1150, y: 1080, heading: 2.3, speed: 43, hull: 110, maxHull: 110, reload: 3, alive: true },
    { id: 2, name: 'RED KITE', kind: 'cutter', x: 1450, y: 690, heading: 2.8, speed: 62, hull: 70, maxHull: 70, reload: 5, alive: true },
    { id: 3, name: 'IRON VOW', kind: 'galleon', x: 2010, y: 1730, heading: -2.4, speed: 34, hull: 160, maxHull: 160, reload: 6, alive: true },
  ];
}

export function aimCannon(state, target) {
  const ship = state.ship;
  const range = distance(ship, target);
  const bearing = Math.atan2(target.y - ship.y, target.x - ship.x);
  const broadside = Math.abs(Math.sin(angleDelta(bearing, ship.heading)));
  state.aim = { x: target.x, y: target.y, range, ready: range < 620 && broadside > 0.36, bearing };
  return state.aim;
}

export function fireBroadside(state, target = state.aim) {
  const ship = state.ship;
  if (!target || state.paused || state.panel || state.defeat || state.victory || ship.reload > 0) return false;
  const aim = aimCannon(state, target);
  if (!aim.ready) {
    state.notice = 'TURN YOUR SIDE TO THE TARGET. RANGE: 620 YARDS.';
    return false;
  }
  if (ship.cargo.powder < 1) {
    state.notice = 'OUT OF POWDER. RESUPPLY AT A PORT.';
    return false;
  }
  ship.cargo.powder--;
  ship.shotsFired++;
  ship.reload = Math.max(1.6, 5 - ship.crew.guns * 0.35);
  for (let i = -1; i <= 1; i++) {
    state.shells.push({
      from: { x: ship.x + Math.cos(ship.heading) * i * 16, y: ship.y + Math.sin(ship.heading) * i * 16 },
      to: { x: aim.x + Math.sin(ship.heading) * i * 22, y: aim.y - Math.cos(ship.heading) * i * 22 },
      age: 0, flight: 1.1 + aim.range / 800, friendly: true, damage: 21 + ship.crew.guns,
    });
  }
  state.flash = 0.3;
  state.shake = 5;
  state.notice = 'BROADSIDE AWAY! THREE IRON SHOTS.';
  return true;
}

export function updateNavalCombat(state, dt) {
  const player = state.ship;
  for (const enemy of state.enemies) {
    if (!enemy.alive) continue;
    const range = distance(enemy, player);
    const desired = Math.atan2(player.y - enemy.y, player.x - enemy.x) + (range < 300 ? 1.2 : 0);
    enemy.heading += clamp(angleDelta(desired, enemy.heading), -dt * 0.42, dt * 0.42);
    enemy.x += Math.cos(enemy.heading) * enemy.speed * dt;
    enemy.y += Math.sin(enemy.heading) * enemy.speed * dt;
    enemy.reload -= dt;
    if (range < 530 && enemy.reload < 0) {
      state.shells.push({ from: { x: enemy.x, y: enemy.y }, to: { x: player.x + Math.cos(player.heading) * player.speed * 0.9, y: player.y + Math.sin(player.heading) * player.speed * 0.9 }, age: 0, flight: 1.8, friendly: false, damage: enemy.kind === 'galleon' ? 17 : 11 });
      enemy.reload = enemy.kind === 'cutter' ? 5 : 7;
    }
  }
  for (const shell of state.shells) {
    shell.age += dt;
    if (shell.age < shell.flight || shell.hit) continue;
    shell.hit = true;
    state.splashes.push({ x: shell.to.x, y: shell.to.y, age: 0, hit: false });
    if (shell.friendly) {
      for (const enemy of state.enemies) {
        if (!enemy.alive || distance(enemy, shell.to) > 85) continue;
        enemy.hull -= shell.damage;
        state.splashes[state.splashes.length - 1].hit = true;
        if (enemy.hull <= 0) {
          enemy.alive = false;
          player.kills++;
          state.loot.push({ x: enemy.x, y: enemy.y, coins: enemy.kind === 'galleon' ? 300 : 120, relic: true, found: false });
          state.notice = `${enemy.name} STRUCK HER COLORS! SALVAGE THE RELIC.`;
        }
      }
    } else if (distance(player, shell.to) < 75) {
      player.hull = Math.max(0, player.hull - shell.damage);
      state.shake = 7;
      if (!player.hull) {
        state.defeat = true;
        state.panel = 'defeat';
      }
    }
  }
  state.shells = state.shells.filter(shell => shell.age < shell.flight + 0.2);
  for (const splash of state.splashes) splash.age += dt;
  state.splashes = state.splashes.filter(splash => splash.age < 1.3);
  state.flash = Math.max(0, state.flash - dt);
  state.shake = Math.max(0, state.shake - dt * 20);
}
