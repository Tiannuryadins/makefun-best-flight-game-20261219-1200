// SKYLANTERN POST — game loop, input, campaign state and screenshot staging.
// Fly the dawn mail: rings, parcels, wind, fuel, stall, landings, upgrades.

import { ROUTES, UPGRADES, routePay } from './config.js';
import { buildArchipelago, buildRouteObjects } from './world.js';
import { newFlight, stepFlight, dropParcel, say } from './flight.js';
import { drawScene } from './render.js';
import { ensureAudio, setEngine, chime, toggleMute } from './audio.js';

const canvas = document.getElementById('sky');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7);

const state = {
  screen: 'title',
  route: ROUTES[0],
  selected: 0,
  unlocked: 1,
  coins: 0,
  best: {},
  upgrades: {},
  workshop: false,
  camera: 'chase',
  time: 0,
  flight: null,
  world: null,
  results: { cargoPay: 0, ringPay: 0, landingPay: 0, total: 0 },
  settled: false,
};

const keys = new Set();
let lastStamp = performance.now();

function startRoute(route) {
  state.route = route;
  const objects = buildRouteObjects(route, seed);
  state.world = { ...objects, islands: buildArchipelago(seed + route.id) };
  state.flight = newFlight(route, state.upgrades);
  state.screen = 'flying';
  state.settled = false;
  say(state.flight, `${route.from} tower: “Mothwing, you are clear for ${route.to}.”`);
}

function settleRoute() {
  if (state.settled) return;
  state.settled = true;
  const f = state.flight;
  state.results = routePay(state.route, f.delivered, f.ringsHit,
    f.crashed ? 'wreck' : f.landingGrade);
  if (!f.crashed) {
    state.coins += state.results.total;
    state.unlocked = Math.max(state.unlocked, Math.min(ROUTES.length, state.route.id + 1));
    state.best[state.route.id] = Math.max(state.best[state.route.id] || 0, f.score);
    chime('land');
  } else {
    chime('crash');
  }
  state.screen = 'results';
}

function readInput() {
  const bank = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0)
    - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
  const pitch = (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0)
    - (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0);
  const throttle = (keys.has('KeyR') || keys.has('ShiftLeft') ? 1 : 0)
    - (keys.has('KeyF') || keys.has('ControlLeft') ? 1 : 0);
  return { bank, pitch, throttle };
}

function frame(stamp) {
  const dt = Math.min(0.05, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  state.time += dt;
  if (state.screen === 'flying') {
    const beforeRings = state.flight.ringsHit;
    const beforeDelivered = state.flight.delivered;
    stepFlight(state.flight, readInput(), state.route, state.world, state.upgrades, dt);
    if (state.flight.ringsHit > beforeRings) chime('ring');
    if (state.flight.delivered > beforeDelivered) chime('drop');
    for (const spark of state.flight.sparks) spark.life -= dt;
    state.flight.sparks = state.flight.sparks.filter((s) => s.life > 0);
    if (state.flight.landed || state.flight.crashed) {
      window.setTimeout(settleRoute, 900);
    }
  }
  setEngine(state.flight ? state.flight.throttle : 0,
    state.flight ? state.flight.speed : 0, state.screen === 'flying');
  drawScene(ctx, state);
  requestAnimationFrame(frame);
}

window.addEventListener('keydown', (event) => {
  ensureAudio();
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
    event.preventDefault();
  }
  if (event.repeat) return;
  keys.add(event.code);

  if (event.code === 'KeyM') {
    const muted = toggleMute();
    if (state.flight) say(state.flight, muted ? 'Sound off.' : 'Sound on.');
    return;
  }
  if (state.screen === 'title' && event.code === 'Enter') {
    state.screen = 'routes';
    return;
  }
  if (state.screen === 'routes') {
    handleRouteBoard(event.code);
    return;
  }
  if (state.screen === 'results' && event.code === 'Enter') {
    state.screen = 'routes';
    return;
  }
  if (event.code === 'KeyC' && (state.screen === 'flying' || state.screen === 'paused')) {
    state.camera = state.camera === 'chase' ? 'cockpit' : 'chase';
    say(state.flight, state.camera === 'cockpit' ? 'Cockpit view — instruments lit.' : 'Chase view.');
  }
  if (event.code === 'KeyP' && state.screen === 'flying') state.screen = 'paused';
  else if (event.code === 'KeyP' && state.screen === 'paused') state.screen = 'flying';
  if (event.code === 'KeyQ' && state.screen === 'paused') state.screen = 'routes';
  if (event.code === 'Space' && state.screen === 'flying') {
    if (dropParcel(state.flight, state.route)) chime('drop');
  }
});

window.addEventListener('keyup', (event) => keys.delete(event.code));
window.addEventListener('pointerdown', ensureAudio);

function handleRouteBoard(code) {
  if (code === 'ArrowDown' || code === 'ArrowRight') {
    state.selected = Math.min(ROUTES.length - 1, state.selected + 1);
  } else if (code === 'ArrowUp' || code === 'ArrowLeft') {
    state.selected = Math.max(0, state.selected - 1);
  } else if (code === 'KeyU') {
    state.workshop = !state.workshop;
  } else if (state.workshop && /^Digit[1-6]$/.test(code)) {
    const upgrade = UPGRADES[Number(code.slice(5)) - 1];
    if (upgrade && !state.upgrades[upgrade.id] && state.coins >= upgrade.cost) {
      state.coins -= upgrade.cost;
      state.upgrades[upgrade.id] = true;
      chime('buy');
    }
  } else if (code === 'Enter') {
    const route = ROUTES[state.selected];
    if (route.id <= state.unlocked) startRoute(route);
  }
}

// Screenshot staging: ?shot=cover|cockpit|routes|landing poses a real scene.
function stageShot(name) {
  if (name === 'routes') {
    state.unlocked = 8;
    state.coins = 640;
    state.selected = 4;
    state.best = { 1: 720, 2: 810, 3: 940, 4: 860 };
    state.upgrades = { engine: true, lamp: true };
    state.workshop = true;
    startRoute(ROUTES[4]);
    state.screen = 'routes';
    return;
  }
  if (name === 'cockpit') {
    state.unlocked = 8;
    startRoute(ROUTES[5]);
    poseFlight({ x: -260, y: -620, alt: 430, heading: 14, pitch: 3, bank: -13, speed: 148, throttle: 0.78 });
    state.flight.ringsHit = 3;
    state.flight.delivered = 1;
    state.flight.cargoLeft = 2;
    state.flight.score = 640;
    state.flight.combo = 2;
    markRings(3);
    state.camera = 'cockpit';
    say(state.flight, 'Star mail — ring glow ahead, instruments lit.');
    return;
  }
  if (name === 'landing') {
    state.unlocked = 8;
    startRoute(ROUTES[4]);
    poseFlight({ x: 760, y: 1500, alt: 150, heading: 6, pitch: -4, bank: 7, speed: 104, throttle: 0.34 });
    state.flight.ringsHit = 7;
    state.flight.delivered = 3;
    state.flight.cargoLeft = 0;
    state.flight.score = 1180;
    markRings(7);
    state.world.drops.forEach((d) => { d.done = true; });
    say(state.flight, 'Owlharbour field in sight — flare her gentle.');
    return;
  }
  // Cover: dawn chase view, ring dead ahead, islands and runway beyond.
  state.unlocked = 8;
  startRoute(ROUTES[0]);
  poseFlight({ x: 210, y: -1280, alt: 372, heading: 13, pitch: 4, bank: -16, speed: 142, throttle: 0.74 });
  state.flight.ringsHit = 2;
  state.flight.delivered = 1;
  state.flight.cargoLeft = 1;
  state.flight.score = 480;
  state.flight.combo = 2;
  markRings(2);
  say(state.flight, 'Through the ring! Gullrest bells ahead.');
}

function poseFlight(pose) {
  Object.assign(state.flight, pose);
  state.flight.time = 42;
  state.time = 42;
}

function markRings(count) {
  state.world.rings.forEach((ring, i) => { ring.hit = i < count; });
}

const shot = params.get('shot');
if (shot) {
  stageShot(shot);
} else {
  startRoute(ROUTES[0]);
  state.screen = 'title';
}
drawScene(ctx, state);
requestAnimationFrame(frame);
