import { PixelCanvas } from './pixels.js';
import { INK as C, drawShipSilhouette, drawPalm, drawChest, drawHarborTown } from './art.js';
import { cargoWeight } from './ships.js';
import { GOODS } from './trade.js';
import { distance } from './world.js';

export const SCREEN = { width: 1280, height: 800, logicalWidth: 640, logicalHeight: 400 };
export const MAP = { x: 14, y: 79, w: 414, h: 266 };
export const BUTTONS = [
  { id: 'sail', x: 14, y: 49, w: 74, h: 21, label: 'SAIL' },
  { id: 'chart', x: 94, y: 49, w: 92, h: 21, label: 'M  CHART' },
  { id: 'crew', x: 192, y: 49, w: 92, h: 21, label: 'C  CREW' },
  { id: 'port', x: 290, y: 49, w: 106, h: 21, label: 'E  DOCK' },
  { id: 'help', x: 402, y: 49, w: 70, h: 21, label: '? HELP' },
  { id: 'pause', x: 478, y: 49, w: 70, h: 21, label: 'P HOLD' },
  { id: 'sound', x: 554, y: 49, w: 72, h: 21, label: 'SOUND' },
];

function box(p, x, y, w, h, fill = C.panel, border = C.line) {
  p.rect(x, y, w, h, border);
  p.rect(x + 1, y + 1, w - 2, h - 2, fill);
}
function rule(p, x, y, w) { p.rect(x, y, w, 1, C.line); }
function bar(p, x, y, w, value, ink = C.green) {
  p.rect(x, y, w, 5, '#203a48');
  p.rect(x, y, Math.max(0, Math.min(w, w * value)), 5, ink);
}
function crewTotal(ship) { return ship.crew.helm + ship.crew.guns + ship.crew.rigging; }
function voyageClock(seconds) {
  const whole = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(whole / 60)).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`;
}
function portTitle(state, port = state.port) {
  const island = state.world.islands.find(candidate => candidate.port === port);
  return island?.name ?? 'OPEN SEA';
}
function button(p, text, x, y, w, h, active = false) {
  box(p, x, y, w, h, active ? C.gold : '#132e40', active ? C.gold : C.line);
  p.center(text, x + w / 2, y + Math.floor((h - 7) / 2), 1, active ? C.dark : C.cream);
}
function compass(p, x, y, r = 16, subdued = false) {
  const ink = subdued ? '#276377' : C.gold;
  p.ring(x, y, r, ink);
  p.poly([[x,y-r-5],[x+4,y],[x,y+r+5],[x-4,y]], ink);
  p.poly([[x-r-5,y],[x,y-3],[x+r+5,y],[x,y+3]], ink);
  p.circle(x,y,3,C.sea);
  if (!subdued) p.center('N',x,y-r-15,1,C.cream);
}

export function mapView(state) {
  if (state.panel === 'chart') return { cx: 1200, cy: 1200, scale: .1 };
  return { cx: state.ship.x + 110, cy: state.ship.y - 135, scale: .43 };
}
export function worldToMap(state, point) {
  const v = mapView(state);
  return { x: MAP.w / 2 + (point.x - v.cx) * v.scale, y: MAP.h / 2 + (point.y - v.cy) * v.scale };
}
export function screenToWorld(state, x, y) {
  const v = mapView(state);
  return { x: v.cx + (x - MAP.x - MAP.w / 2) / v.scale, y: v.cy + (y - MAP.y - MAP.h / 2) / v.scale };
}

function drawChartedWater(p, state) {
  p.clear(C.sea);
  for (let y = 0; y < MAP.h; y += 2) {
    if (y < 40 || y > 230) p.rect(0,y,MAP.w,2,'#123e55');
  }
  for (let y = 17; y < MAP.h; y += 33) p.line(0,y,MAP.w,y,'#225367');
  for (let x = 9; x < MAP.w; x += 42) p.line(x,0,x,MAP.h,'#225367');
  const center = { x: 315, y: 190 };
  for (const a of [0.3, 0.85, 1.6, 2.35, 2.9]) {
    p.line(center.x - Math.cos(a) * 500, center.y - Math.sin(a) * 500, center.x + Math.cos(a) * 500, center.y + Math.sin(a) * 500, '#1b5063');
  }
  for (let i = 0; i < 90; i++) {
    const x = (i * 79 + 17) % MAP.w;
    const y = (i * 47 + 33) % MAP.h;
    const drift = Math.floor(Math.sin(state.time * .4 + i) * 2);
    p.line(x,y+drift,x+5+(i%4),y+drift,i%5 ? '#256275' : '#387b83');
    if (i % 7 === 0) p.line(x+3,y+3+drift,x+7,y+3+drift,'#2e6b7a');
  }
  compass(p,350,214,27,true);
  for (let i = 0; i < 10; i++) {
    p.text(String.fromCharCode(65+i),i*42+11,3,1,'#51818b');
    p.rect(i*42+8,0,1,3,'#51818b');
  }
}

function drawIsland(p, state, island) {
  const m = worldToMap(state,island), scale = mapView(state).scale;
  const r = island.radius * scale;
  if (m.x < -r-70 || m.y < -r-20 || m.x > MAP.w+r+70 || m.y > MAP.h+r+20) return;
  const outline = island.coast.map(q => [m.x+q.x*scale, m.y+q.y*scale*.7]);
  const shore = outline.map(([x,y]) => [m.x+(x-m.x)*1.18,m.y+(y-m.y)*1.18]);
  p.poly(shore,'#256e78');
  p.poly(outline,'#c2b185');
  p.poly(outline.map(([x,y]) => [m.x+(x-m.x)*.84,m.y+(y-m.y)*.8-2]),'#5d8270');
  p.poly(outline.map(([x,y]) => [m.x+(x-m.x)*.62,m.y+(y-m.y)*.55-4]),'#456959');
  if (scale > .2) {
    drawPalm(p,m.x-5,m.y+5,.7);
    drawPalm(p,m.x+21,m.y+1,.55);
  }
  if (island.port) {
    p.circle(m.x,m.y,4,C.gold);
    p.rect(m.x-1,m.y-9,2,12,C.cream);
    p.poly([[m.x+1,m.y-9],[m.x+9,m.y-6],[m.x+1,m.y-3]],C.gold);
    if (state.panel === 'chart') {
      const name = island.port === 'lantern' ? 'LANTERN' : island.port === 'cinder' ? 'CINDER' : 'GLASS VAULT';
      const yy = m.y+22;
      box(p,m.x-name.length*3-4,yy-3,name.length*6+8,14,C.deep,'#49706f');
      p.center(name,m.x,yy,1,C.cream);
    }
  } else if (state.panel === 'chart') p.center(island.name,m.x,m.y+19,1,'#77a79f');
}

function drawSeaRoutes(p, state) {
  for (const [a,b] of state.world.routes.slice(0,3)) {
    const start = worldToMap(state,state.world.islands[a]);
    const end = worldToMap(state,state.world.islands[b]);
    p.dashed(start.x,start.y,end.x,end.y,'#9c916b',1,4);
  }
  if (state.destination) {
    const s = worldToMap(state,state.ship), d = worldToMap(state,state.destination);
    p.dashed(s.x,s.y,d.x,d.y,C.gold,2,4);
    p.ring(d.x,d.y,7,C.gold);
  }
  for (const loot of [...state.world.treasures,...state.loot]) {
    if (loot.found) continue;
    const q = worldToMap(state,loot);
    p.poly([[q.x,q.y-4],[q.x+4,q.y],[q.x,q.y+4],[q.x-4,q.y]],C.gold);
  }
}

function drawCannonballArcs(p, state) {
  const source = worldToMap(state,state.ship);
  for (const shell of state.shells) {
    const a = worldToMap(state,shell.from), b = worldToMap(state,shell.to);
    const start = { x:a.x+15,y:a.y-15 };
    const end = { x:b.x,y:b.y+1 };
    const lift = 55;
    const curve = t => ({ x:start.x+(end.x-start.x)*t,y:start.y+(end.y-start.y)*t-Math.sin(Math.PI*t)*lift });
    for (let i = 0; i < 35; i++) {
      if (i%5 === 4) continue;
      const q = curve(i/35), r = curve((i+1)/35);
      p.line(q.x,q.y,r.x,r.y,shell.friendly ? '#b4a66e' : '#bb6b69',1);
    }
    const t = Math.min(1,shell.age/shell.flight), pos = curve(t);
    p.circle(pos.x,pos.y,4,shell.friendly ? C.gold : C.red);
    p.circle(pos.x-1,pos.y-1,1.5,C.cream);
    p.line(pos.x-11,pos.y+7,pos.x-5,pos.y+3,C.orange,2);
    p.ellipse(end.x,end.y+4,9,3,'#6caaa4');
  }
  for (const splash of state.splashes) {
    const q = worldToMap(state,splash);
    const r = 6+splash.age*9;
    p.ellipse(q.x,q.y+5,r,3,C.foam);
    for (let i = -2;i <= 2;i++) p.line(q.x+i*4,q.y+2,q.x+i*6,q.y-10-Math.abs(i)*3,splash.hit ? C.orange : C.cream,2);
  }
  if (state.aim && state.chapter !== 'treasure') {
    const q = worldToMap(state,state.aim);
    const ink = state.aim.ready ? C.orange : C.muted;
    p.ring(q.x,q.y,14,ink);
    p.line(q.x-20,q.y,q.x-10,q.y,ink);
    p.line(q.x+10,q.y,q.x+20,q.y,ink);
    p.line(q.x,q.y-20,q.x,q.y-10,ink);
    if (!state.shells.length) p.dashed(source.x+20,source.y-12,q.x,q.y,ink,1,5);
  }
}

function drawFleet(p, state) {
  const player = worldToMap(state,state.ship);
  if (state.panel === 'chart') {
    for (const enemy of state.enemies.filter(e => e.alive)) {
      const q = worldToMap(state,enemy);
      p.poly([[q.x,q.y-5],[q.x+4,q.y+4],[q.x-4,q.y+4]],C.red);
    }
    p.ring(player.x,player.y,8,C.gold);
    p.poly([[player.x+7,player.y-2],[player.x-5,player.y-6],[player.x-5,player.y+6]],C.cream);
    return;
  }
  for (const enemy of state.enemies) {
    if (!enemy.alive) continue;
    const q = worldToMap(state,enemy);
    if (q.x < -50 || q.x > MAP.w+50 || q.y < 20 || q.y > MAP.h+90) continue;
    const scale = enemy.kind === 'cutter' ? .37 : enemy.kind === 'galleon' ? .68 : .61;
    drawShipSilhouette(p,q.x,q.y,scale,enemy.kind,enemy.heading);
    box(p,q.x-46,q.y+23,92,13,C.dark,'#5c6064');
    p.center(enemy.name,q.x,q.y+26,1,C.orange);
    bar(p,q.x-34,q.y+39,68,enemy.hull/enemy.maxHull,C.red);
  }
  drawShipSilhouette(p,player.x,player.y,.89,'finch',state.ship.heading,state.flash > 0);
  p.center('WAYWARD FINCH',player.x,player.y+27,1,C.cream);
}

function drawWindRose(p, state) {
  box(p,351,13,51,66,C.deep,'#3c6a77');
  p.center('WIND',377,19,1,C.foam);
  compass(p,377,48,12);
  const a = state.wind.angle;
  p.line(377,48,377+Math.cos(a)*13,48+Math.sin(a)*13,C.cream,2);
  p.center(`${Math.round(state.wind.strength*100)}%`,377,68,1,C.gold);
}

function drawChartScene(p,state) {
  drawSeaRoutes(p,state);
  for (const island of state.world.islands) drawIsland(p,state,island);
  drawFleet(p,state);
  box(p,10,15,130,31,C.deep,'#56716e');
  p.text('THE AMBER SEA',18,21,1,C.gold);
  p.text('THREE PORTS. ONE RELIC.',18,33,1,C.cream);
  p.text('BUY 18G',32,191,1,C.gold);
  p.text('SELL 39G',244,62,1,C.gold);
  p.text('RELIC +600G',269,238,1,C.gold);
  p.center('CLICK A COURSE / M TO RETURN',207,253,1,C.foam);
}

function drawHarborScene(p,state) {
  const port = state.port ?? 'lantern';
  const marketLine = port === 'lantern' ? 'SPICE OUT. SILK HOME. GOLD BETWEEN.' : port === 'cinder' ? 'SPICE HOME. SILK OUT. GOLD BETWEEN.' : 'RELICS TO THE VAULT. TRADE FOR THE NEXT RUN.';
  drawHarborTown(p,263,118,.88);
  drawShipSilhouette(p,101,168,.60,'finch',-.1);
  p.line(145,169,272,163,'#a3a785',1);
  p.text(portTitle(state, port),15,15,2,C.cream);
  p.text(marketLine,16,36,1,C.gold);
  box(p,12,192,390,64,C.deep,'#8c8a64');
  p.text('MARKET',22,201,1,C.gold);
  p.text('HOLD',173,201,1,C.muted);
  p.text('BUY',248,201,1,C.green);
  p.text('SELL',325,201,1,C.orange);
  for (const [index,key] of ['spice','silk','powder'].entries()) {
    const y = 214+index*13, good = GOODS[key];
    p.text(good.label,22,y,1,C.cream);
    p.text(String(state.ship.cargo[key]),181,y,1,C.gold);
    button(p,`+ ${good.prices[port]}G`,232,y-3,62,12);
    button(p,`- ${good.prices[port]}G`,310,y-3,62,12);
  }
  p.text('R REPAIR  /  V DELIVER  /  E LEAVE',18,178,1,C.foam);
}

function drawTreasureScene(p,state) {
  drawHarborTown(p,325,110,.57);
  drawShipSilhouette(p,84,154,.58,'finch',-.1);
  // The conquered brig is a wreck, not a new decorative enemy.
  p.poly([[311,174],[368,170],[351,183],[319,185]],'#5b4750');
  p.line(339,177,321,147,'#a4977e',2);
  p.poly([[323,148],[336,166],[311,165]],'#898d80');
  p.ellipse(345,188,33,5,'#225e6c');
  p.text('THE GLASS RELIC',15,15,2,C.cream);
  p.text('A CROWN LOST. A LEGEND FOUND.',16,36,1,C.gold);
  drawChest(p,225,164,1.15,true);
  for (const [x,y] of [[174,112],[264,97],[281,161],[186,174]]) {
    p.line(x-4,y,x+4,y,C.gold);
    p.line(x,y-4,x,y+4,C.gold);
  }
  box(p,24,211,366,42,C.deep,C.gold);
  const rewardGold = state.reward?.gold ?? 0;
  const relicStatus = state.ship.cargo.relic > 0 ? 'RELIC SECURED' : 'HOLD EMPTY';
  p.text(`+${rewardGold} GOLD`,37,220,2,C.gold);
  p.text(relicStatus,231,220,1,C.foam);
  p.text('DELIVER TO THE GLASS VAULT: +600G',37,239,1,C.cream);
}

function drawCrewScene(p,state) {
  drawFleet(p,state);
  box(p,18,16,378,118,C.deep,C.gold);
  p.text('ALL HANDS ON DECK',31,29,2,C.cream);
  p.text(`${crewTotal(state.ship)} SOULS. EVERY STATION MATTERS.`,31,52,1,C.gold);
  const rows = [['HELM','TURN FASTER',state.ship.crew.helm],['GUNS','RELOAD FASTER',state.ship.crew.guns],['RIGGING','CATCH MORE WIND',state.ship.crew.rigging]];
  rows.forEach(([name,detail,count],i) => {
    const y = 73+i*18;
    p.text(`${i+1} ${name}`,31,y,1,C.cream);
    p.text(detail,123,y,1,C.foam);
    p.text(`${count} HANDS`,308,y,1,C.gold);
  });
  p.text('PRESS 1 / 2 / 3 TO REASSIGN A HAND',31,122,1,C.orange);
}

function drawHelp(p,state) {
  box(p,13,12,388,243,C.deep,C.gold);
  p.text('CAPTAIN\'S ORDERS',28,25,2,C.cream);
  const lines = [
    'W / S    RAISE / LOWER SAILS',
    'A / D    TURN THE HELM',
    'MOUSE    AIM THE BROADSIDE',
    'SPACE    FIRE THREE CANNONBALLS',
    'M        OPEN CHART / CLICK A COURSE',
    'C        CREW / 1 2 3 REASSIGN',
    'E        DOCK / LEAVE A NEARBY PORT',
    'R / V    REPAIR / DELIVER AT PORT',
    'P        PAUSE / RESUME',
    'ESC      CLOSE A PANEL',
  ];
  lines.forEach((text,i) => p.text(text,28,53+i*15,1,i%2 ? C.foam : C.cream));
  p.text('BUY SPICE AT LANTERN. SELL AT CINDER.',28,213,1,C.gold);
  p.text('SINK A PIRATE. TAKE A RELIC TO THE VAULT.',28,228,1,C.gold);
  p.text('TURN YOUR SIDE TO FIRE. LEAD MOVING SAILS.',28,241,1,C.orange);
}

function drawSailingScene(p,state) {
  drawSeaRoutes(p,state);
  for (const island of state.world.islands) drawIsland(p,state,island);
  drawFleet(p,state);
  drawCannonballArcs(p,state);
  drawWindRose(p,state);
  box(p,10,14,164,29,C.deep,'#49737a');
  p.text('THE AMBER SEA',18,20,1,C.gold);
  p.text(`CHARTED WATERS / ${voyageClock(state.time)}`,18,32,1,C.foam);
  if (state.chapter === 'broadside') {
    const shots = state.shells.filter(shell => shell.friendly && !shell.hit).length;
    const range = Math.round(state.aim?.range ?? 0);
    box(p,13,237,295,20,C.dark,'#c28859');
    p.text('BROADSIDE AWAY',22,244,1,C.gold);
    p.text(`${shots} SHOTS / ${range} YDS`,172,244,1,C.cream);
  } else {
    box(p,13,237,295,20,C.dark,'#49737a');
    p.text('FOLLOW THE WIND. FIND YOUR FORTUNE.',22,244,1,C.cream);
  }
}

function drawMap(p,state) {
  const sea = new PixelCanvas(MAP.w,MAP.h);
  drawChartedWater(sea,state);
  if (state.panel === 'chart') drawChartScene(sea,state);
  else if (state.panel === 'port') drawHarborScene(sea,state);
  else if (state.panel === 'treasure' || state.victory) drawTreasureScene(sea,state);
  else {
    drawSailingScene(sea,state);
    if (state.panel === 'crew') drawCrewScene(sea,state);
    if (state.panel === 'help') drawHelp(sea,state);
  }
  for (let y = 0; y < MAP.h; y++) p.pixels.set(sea.pixels.subarray(y*MAP.w,(y+1)*MAP.w),(y+MAP.y)*640+MAP.x);
  p.line(MAP.x,MAP.y,MAP.x+MAP.w,MAP.y,C.line);
  p.line(MAP.x,MAP.y+MAP.h,MAP.x+MAP.w,MAP.y+MAP.h,C.line);
}

function drawHorizonWatch(p,state) {
  const x = 447, y = 160;
  box(p,x,y,170,45,'#234e62','#437582');
  p.rect(x+1,y+23,168,21,'#163e54');
  p.line(x+1,y+23,x+168,y+23,'#9fae8d');
  p.circle(x+27,y+18,10,'#d8c791');
  p.rect(x+1,y+23,168,21,'#163e54');
  p.text('HORIZON WATCH',x+7,y+5,1,C.cream);
  const enemy = state.enemies.find(e => e.alive);
  if (enemy) {
    p.poly([[x+98,y+26],[x+150,y+26],[x+141,y+33],[x+106,y+33]],'#382e40');
    p.line(x+121,y+26,x+121,y+5,'#c9c4ab');
    p.poly([[x+119,y+7],[x+119,y+23],[x+105,y+23]],C.cream);
    p.poly([[x+124,y+9],[x+137,y+23],[x+124,y+23]],'#b9c9b1');
    p.text(`${Math.round(distance(state.ship,enemy))} YDS`,x+7,y+33,1,C.gold);
  } else p.text('CLEAR HORIZON',x+7,y+33,1,C.green);
}

function drawCommandDeck(p,state) {
  box(p,438,79,188,266,C.panel,C.line);
  p.text('THE FINCH',448,89,2,C.cream);
  p.text(`${Math.floor(state.ship.gold)}G`,448,113,2,C.gold);
  p.text(`${crewTotal(state.ship)} HANDS`,557,117,1,C.foam);
  p.text(`HULL ${Math.ceil(state.ship.hull)}%`,448,137,1,C.muted);
  bar(p,510,138,106,state.ship.hull/100,state.ship.hull<35 ? C.red : C.green);
  drawHorizonWatch(p,state);
  p.text('CREW STATIONS',448,214,1,C.gold);
  const stations = [['HELM','helm',C.foam],['GUNS','guns',C.orange],['RIG','rigging',C.green]];
  stations.forEach(([name,key,ink],i) => {
    const y = 231+i*13;
    p.text(name,448,y,1,C.cream);
    for (let j = 0;j < 8;j++) p.rect(485+j*11,y,8,7,j<state.ship.crew[key] ? ink : '#294352');
    p.text(String(state.ship.crew[key]),585,y,1,ink);
    p.text('+',608,y,1,C.gold);
  });
  rule(p,448,272,168);
  p.text('HOLD',448,280,1,C.gold);
  p.text(`${Math.round(cargoWeight(state.ship))}/${state.ship.capacity}`,574,280,1,C.foam);
  const items = [['SPICE','spice',C.gold],['SILK','silk','#b8a8cf'],['POWDER','powder',C.orange],['RELIC','relic',C.foam]];
  items.forEach(([name,key,ink],i) => {
    const x = 448+(i%2)*87, y = 294+Math.floor(i/2)*24;
    box(p,x,y,81,20,'#0c2132','#294b5b');
    p.rect(x+5,y+6,6,6,ink);
    p.text(name,x+16,y+7,1,C.muted);
    p.text(String(state.ship.cargo[key]),x+64,y+7,1,ink);
  });
}

function drawVoyageObjectives(p,state) {
  box(p,438,79,188,266,C.panel,C.line);
  p.text('YOUR VOYAGE',448,90,2,C.cream);
  p.text('FORTUNE FAVORS A COURSE.',448,113,1,C.foam);
  const steps = [
    ['01','BUY LOW','LANTERN: SPICE 18G',C.gold],
    ['02','SELL HIGH','CINDER: SPICE 39G',C.orange],
    ['03','TAKE A RELIC','SINK A PIRATE SHIP',C.foam],
    ['04','OPEN THE VAULT','DELIVER: +600 GOLD',C.green],
  ];
  steps.forEach(([n,title,detail,ink],i) => {
    const y = 139+i*43;
    box(p,448,y,23,23,C.deep,ink);
    p.text(n,454,y+8,1,ink);
    p.text(title,479,y+3,1,C.cream);
    p.text(detail,479,y+17,1,ink);
  });
  rule(p,448,315,168);
  p.text('GOLD PORTS / RED PIRATES',448,324,1,C.muted);
  p.text('GOLD DIAMONDS / SEA LOOT',448,335,1,C.muted);
}

function drawTitleAndControls(p,state) {
  p.text('BRASSWAKE',14,10,4,C.cream);
  p.text('A PIRATE TRADING VOYAGE',243,15,1,C.gold);
  p.text('THE WIND IS YOUR FIRST MATE.',243,29,1,C.foam);
  p.text('AMBER SEA',510,13,2,C.gold);
  p.text('FIXED STAR / 172903',511,33,1,C.muted);
  for (const b of BUTTONS) {
    const selected = b.id === state.panel || (b.id === 'sail' && !state.panel);
    const text = b.id === 'pause' ? state.paused ? 'RESUME' : 'P HOLD' : b.id === 'sound' ? state.sound ? 'SND ON' : 'SND OFF' : b.label;
    button(p,text,b.x,b.y,b.w,b.h,selected);
  }
}

function drawStatusBar(p,state) {
  box(p,14,354,414,24,C.deep,'#345365');
  const text = state.victory ? 'VAULT OPEN. VOYAGE COMPLETE. +600 GOLD!' : state.defeat ? 'SHIP LOST. R TO BEGIN AGAIN.' : state.notice;
  // Messages remain readable; the full wording is preserved in the log/state.
  p.text(text.slice(0,66),22,362,1,state.victory ? C.gold : C.cream);
  let action = state.ship.reload > 0 ? `LOADING ${state.ship.reload.toFixed(1)}S` : 'FIRE BROADSIDE';
  if (state.panel === 'port') action = 'E  LEAVE PORT';
  else if (state.panel === 'chart') action = 'PLOT A COURSE';
  else if (state.panel) action = 'ESC  TO SAIL';
  else if (state.paused) action = 'ENTER TO SAIL';
  box(p,438,354,188,24,C.gold,C.gold);
  p.center(action,532,362,1,C.dark);
  p.text('W/S SAIL   A/D HELM   MOUSE AIM   SPACE FIRE   E DOCK   M CHART   C CREW',14,387,1,C.muted);
}

export function renderVoyage(state) {
  const p = new PixelCanvas();
  p.clear(C.bg);
  drawTitleAndControls(p,state);
  drawMap(p,state);
  if (state.panel === 'chart') drawVoyageObjectives(p,state);
  else drawCommandDeck(p,state);
  if (state.defeat) {
    box(p,39,154,364,107,C.dark,C.red);
    p.center('THE SEA TAKES HER',221,175,2,C.cream);
    p.center('PRESS R TO START A NEW VOYAGE',221,212,1,C.gold);
    p.center('EVERY CAPTAIN LEARNS TO LEAD A SHOT.',221,235,1,C.muted);
  }
  if (state.victory) {
    box(p,38,90,366,47,C.deep,C.gold);
    p.center('THE VAULT OPENS',221,101,2,C.gold);
    p.center('RELIC DELIVERED. YOUR LEGEND BEGINS.',221,125,1,C.cream);
  }
  drawStatusBar(p,state);
  return p;
}
