import { createVoyage, createScene, updateVoyage } from './scenes.js';
import { renderVoyage, BUTTONS, MAP, screenToWorld } from './renderer.js';
import { aimCannon, fireBroadside } from './combat.js';
import { reassignCrew } from './ships.js';
import { dockAtPort, tradeCargo, repairShip, deliverRelic } from './trade.js';
import { ShipAudio } from './audio.js';

const canvas = document.getElementById('game');
const context = canvas.getContext('2d', { alpha: false });
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let state = shot ? createScene(shot) : createVoyage(172903);
if (!shot) { state.panel = 'help'; state.paused = true; }
const input = { left: false, right: false, up: false, down: false, destination: null };
const audio = new ShipAudio();
let lastTime = 0, accumulator = 0, lastFrame = -1;
let lastGold = state.ship.gold;

function closePanel() {
  state.panel = null;
  state.port = null;
  state.paused = false;
  state.ship.sail = Math.max(.55, state.ship.sail);
}
function openPanel(name) {
  if (state.panel === name) { closePanel(); return; }
  state.panel = name;
}
function shoot() {
  if (fireBroadside(state)) audio.cannon();
}
function perform(id) {
  if (id === 'sail') closePanel();
  else if (id === 'chart') openPanel('chart');
  else if (id === 'crew') openPanel('crew');
  else if (id === 'help') openPanel('help');
  else if (id === 'pause') state.paused = !state.paused;
  else if (id === 'sound') state.sound = audio.toggle();
  else if (id === 'port') {
    if (state.panel === 'port') closePanel();
    else dockAtPort(state);
  }
}
function pointFromEvent(event) {
  const r = canvas.getBoundingClientRect();
  return { x: (event.clientX-r.left)/r.width*640, y: (event.clientY-r.top)/r.height*400 };
}
function inRect(point, rect) {
  return point.x >= rect.x && point.y >= rect.y && point.x < rect.x+rect.w && point.y < rect.y+rect.h;
}
canvas.addEventListener('pointermove', event => {
  if (state.paused || state.panel) return;
  const q = pointFromEvent(event);
  if (inRect(q,MAP)) aimCannon(state,screenToWorld(state,q.x,q.y));
});
canvas.addEventListener('pointerdown', event => {
  const q = pointFromEvent(event);
  for (const b of BUTTONS) if (inRect(q,b)) { perform(b.id); return; }
  if (q.x >= 438 && q.y >= 354 && q.y < 378) {
    if (state.panel === 'port' || state.panel === 'crew' || state.panel === 'help' || state.panel === 'treasure') closePanel();
    else if (state.paused) { state.paused = false; state.ship.sail = 1; }
    else if (!state.panel) shoot();
    return;
  }
  if (q.x >= 598 && q.x <= 624 && q.y >= 226 && q.y < 267 && state.panel !== 'chart') {
    const station = ['helm','guns','rigging'][Math.floor((q.y-226)/13)];
    if (station) reassignCrew(state.ship,station);
    return;
  }
  if (!inRect(q,MAP)) return;
  if (state.panel === 'chart') {
    state.destination = screenToWorld(state,q.x,q.y);
    input.destination = state.destination;
    state.notice = 'COURSE SET. M TO RETURN TO THE HELM.';
    return;
  }
  if (state.panel === 'port') {
    const row = Math.floor((q.y-MAP.y-211)/13);
    const good = ['spice','silk','powder'][row];
    if (good && q.x >= MAP.x+232 && q.x < MAP.x+294) tradeCargo(state,good,true);
    if (good && q.x >= MAP.x+310 && q.x < MAP.x+372) tradeCargo(state,good,false);
    return;
  }
  if (!state.panel && !state.paused) { aimCannon(state,screenToWorld(state,q.x,q.y)); shoot(); }
});
canvas.addEventListener('contextmenu', event => event.preventDefault());
const movement = { KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down' };
window.addEventListener('keydown', event => {
  if (['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.code)) event.preventDefault();
  if (movement[event.code]) {
    input[movement[event.code]] = true;
    if (event.code === 'KeyA' || event.code === 'KeyD' || event.code === 'ArrowLeft' || event.code === 'ArrowRight') { input.destination = null; state.destination = null; }
  }
  if (event.repeat) return;
  if (event.code === 'Space') shoot();
  if (event.code === 'Enter' || event.code === 'Escape') { if (!state.victory && !state.defeat) closePanel(); }
  if (event.code === 'KeyM') perform('chart');
  if (event.code === 'KeyC') perform('crew');
  if (event.code === 'KeyE') perform('port');
  if (event.code === 'KeyH' || event.code === 'Slash') perform('help');
  if (event.code === 'KeyP') perform('pause');
  if (event.code === 'KeyV') deliverRelic(state);
  if (event.code === 'KeyR') {
    if (state.defeat || state.victory) { state = createVoyage(172903); input.destination = null; lastGold = state.ship.gold; }
    else repairShip(state);
  }
  if (['Digit1','Digit2','Digit3'].includes(event.code)) reassignCrew(state.ship,['helm','guns','rigging'][Number(event.code.slice(-1))-1]);
  draw();
});
window.addEventListener('keyup', event => { if (movement[event.code]) input[movement[event.code]] = false; });
window.addEventListener('blur', () => { for (const key of ['left','right','up','down']) input[key] = false; state.paused = true; });

function draw() {
  const pixels = renderVoyage(state).rgba(2);
  context.putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer),1280,800),0,0);
}
function frame(now) {
  const elapsed = lastTime ? Math.min(.1,(now-lastTime)/1000) : 0;
  lastTime = now;
  accumulator += elapsed;
  while (accumulator >= 1/30) {
    updateVoyage(state,input,1/30);
    if (input.destination && Math.hypot(state.ship.x-input.destination.x,state.ship.y-input.destination.y) < 40) { input.destination = null; state.destination = null; }
    accumulator -= 1/30;
  }
  if (state.ship.gold > lastGold) audio.coin();
  lastGold = state.ship.gold;
  if (now-lastFrame >= 1000/30) { draw(); lastFrame = now; }
  requestAnimationFrame(frame);
}
// A read-only inspector makes local playtests reproducible without hidden gameplay controls.
window.brasswake = { get state() { return state; }, render: () => renderVoyage(state).rgba(2) };
draw();
requestAnimationFrame(frame);
