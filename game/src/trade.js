import { distance, nearestPort } from './world.js';
import { cargoWeight } from './ships.js';

export const GOODS = {
  spice: { label: 'AMBER SPICE', weight: 2, prices: { lantern: 18, cinder: 39, vault: 27 } },
  silk: { label: 'MOON SILK', weight: 2, prices: { lantern: 44, cinder: 22, vault: 36 } },
  powder: { label: 'POWDER', weight: 0.2, prices: { lantern: 3, cinder: 5, vault: 4 } },
};

export function dockAtPort(state) {
  const port = nearestPort(state.world, state.ship);
  if (distance(state.ship, port) > port.radius + 190) {
    state.notice = 'SAIL CLOSER TO A PORT TO DOCK.';
    return false;
  }
  state.port = port.port;
  state.panel = 'port';
  state.ship.sail = 0;
  state.ship.speed = 0;
  state.notice = `DOCKED AT ${port.name}. BUY LOW. SELL HIGH.`;
  return true;
}

export function tradeCargo(state, good, buying) {
  const item = GOODS[good];
  if (!state.port || !item) return false;
  const ship = state.ship;
  const price = item.prices[state.port];
  if (buying) {
    if (ship.gold < price || cargoWeight(ship) + item.weight > ship.capacity) {
      state.notice = 'NOT ENOUGH GOLD OR FREE HOLD SPACE.';
      return false;
    }
    ship.gold -= price;
    ship.cargo[good]++;
  } else {
    if (ship.cargo[good] < 1) return false;
    ship.cargo[good]--;
    ship.gold += price;
    state.profit += price;
  }
  state.notice = `${buying ? 'LOADED' : 'SOLD'} ${item.label}: ${price} GOLD.`;
  return true;
}

export function repairShip(state) {
  const cost = Math.ceil((state.ship.maxHull - state.ship.hull) * 1.2);
  if (!state.port || cost < 1) return false;
  if (state.ship.gold < cost) {
    state.notice = `REPAIRS COST ${cost} GOLD.`;
    return false;
  }
  state.ship.gold -= cost;
  state.ship.hull = state.ship.maxHull;
  state.notice = 'NEW TIMBER. FULL HULL. READY FOR THE OPEN SEA.';
  return true;
}

export function collectSeaLoot(state) {
  for (const cache of [...state.world.treasures, ...state.loot]) {
    if (!cache.found && distance(state.ship, cache) < 80) {
      cache.found = true;
      state.ship.gold += cache.coins;
      if (cache.relic) {
        state.ship.cargo.relic++;
        state.panel = 'treasure';
      }
      state.notice = `SALVAGED +${cache.coins} GOLD${cache.relic ? ' AND A GLASS RELIC!' : '!'}`;
      state.log.unshift(state.notice);
      state.treasureCount++;
      state.reward = { gold: cache.coins, relic: Boolean(cache.relic), time: 5 };
    }
  }
}

export function deliverRelic(state) {
  if (state.port !== 'vault' || state.ship.cargo.relic < 1) {
    state.notice = 'BRING A GLASS RELIC TO THE GLASS VAULT.';
    return false;
  }
  state.ship.cargo.relic--;
  state.ship.gold += 600;
  state.victory = true;
  state.panel = 'victory';
  state.notice = 'THE GLASS VAULT IS OPEN. YOUR LEGEND BEGINS.';
  return true;
}
