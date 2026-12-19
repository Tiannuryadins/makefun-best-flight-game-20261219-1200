// Flight model for the Mothwing K-7: throttle, stall, wind, fuel, damage.
// Arcade-honest: slow and heavy stalls, fast and steep sinks, gusts shove.

import { cargoById } from './config.js';
import { terrainHeight } from './world.js';

export function newFlight(route, upgrades) {
  const cargoWeight = route.cargo.reduce((sum, id) => sum + cargoById(id).weight, 0);
  return {
    x: 0, y: -3100, alt: 190,
    heading: 8, pitch: 2, bank: 0,
    speed: 118, throttle: 0.62, vertical: 0,
    fuel: upgrades.tank ? 135 : 100,
    fuelMax: upgrades.tank ? 135 : 100,
    hull: 100,
    cargoWeight,
    cargoLeft: route.cargo.length,
    delivered: 0,
    ringsHit: 0,
    combo: 0,
    bestCombo: 0,
    score: 0,
    time: 0,
    stalled: false,
    gust: 0,
    windNow: route.wind,
    message: '',
    messageAt: -9,
    landed: false,
    crashed: false,
    landingGrade: '',
    parcels: [],
    sparks: [],
  };
}

export function stallSpeed(flight, upgrades) {
  const base = 62 + flight.cargoWeight * 2.4;
  return upgrades.wings ? base - 9 : base;
}

export function say(flight, text) {
  flight.message = text;
  flight.messageAt = flight.time;
}

export function stepFlight(flight, input, route, world, upgrades, dt) {
  if (flight.landed || flight.crashed) return;
  flight.time += dt;

  // Wind: steady trade wind plus slow breathing gusts.
  const gustWave = Math.sin(flight.time * 0.55) + Math.sin(flight.time * 1.7 + 2.1) * 0.6;
  const gustScale = route.weather === 'storm' ? 1.7 : 1;
  flight.gust = gustWave * route.wind * 0.55 * gustScale * (upgrades.rudder ? 0.5 : 1);
  flight.windNow = Math.max(0, route.wind + flight.gust);

  // Controls answer at every speed, but sluggishly when slow.
  const authority = Math.min(1.25, Math.max(0.35, flight.speed / 130));
  const bankTarget = input.bank * 52 * authority;
  flight.bank += (bankTarget - flight.bank) * Math.min(1, dt * 3.4);
  const pitchTarget = input.pitch * 17 * authority;
  flight.pitch += (pitchTarget - flight.pitch) * Math.min(1, dt * 2.8);
  flight.throttle = clamp(flight.throttle + input.throttle * dt * 0.55, 0, 1);

  // Turn rate grows with bank, shrinks with speed.
  flight.heading = wrapDeg(flight.heading + Math.sin(flight.bank * Math.PI / 180) * 46 * dt * (120 / Math.max(60, flight.speed)));

  // Engine, drag, gravity along the flight path, cargo weight.
  const thrust = flight.throttle * (upgrades.engine ? 88 : 74);
  const drag = 0.0016 * flight.speed * flight.speed + Math.abs(flight.bank) * 0.12;
  const gravityPull = Math.sin(flight.pitch * Math.PI / 180) * 52;
  const weightDrag = flight.cargoWeight * 0.55;
  flight.speed += (thrust - drag - gravityPull - weightDrag) * dt;
  flight.speed = clamp(flight.speed, 28, 235);

  // Stall: nose drops, lift fades, the Mothwing mushes downward.
  const stall = stallSpeed(flight, upgrades);
  flight.stalled = flight.speed < stall;
  let climb = Math.sin(flight.pitch * Math.PI / 180) * flight.speed * 0.92;
  climb -= Math.max(0, 92 - flight.speed) * 0.55;
  if (flight.stalled) {
    climb -= (stall - flight.speed) * 1.9;
    flight.pitch += (-13 - flight.pitch) * dt * 1.6;
    if (flight.time - flight.messageAt > 3) say(flight, 'STALL — nose down, throttle up!');
  }
  flight.vertical = climb;
  flight.alt += climb * dt;

  // Move through the world, pushed by the wind.
  const rad = flight.heading * Math.PI / 180;
  const windRad = route.windDir * Math.PI / 180;
  const groundSpeed = flight.speed * 2.15;
  flight.x += (Math.sin(rad) * groundSpeed + Math.sin(windRad) * flight.windNow * 2.4) * dt;
  flight.y += (Math.cos(rad) * groundSpeed + Math.cos(windRad) * flight.windNow * 2.4) * dt;

  // Fuel burns with throttle; an empty tank turns the sortie into a glide.
  flight.fuel = Math.max(0, flight.fuel - dt * (0.32 + flight.throttle * 1.05));
  if (flight.fuel <= 0) {
    flight.throttle = 0;
    if (flight.time - flight.messageAt > 4) say(flight, 'Tank dry — glide her home!');
  }

  // Fragile cargo hates violent banks unless the hold is padded.
  if (Math.abs(flight.bank) > 44 && !upgrades.hold && flight.cargoLeft > 0) {
    flight.hull -= dt * 1.1;
    if (flight.time - flight.messageAt > 4) say(flight, 'Easy! The cargo is sliding!');
  }

  updateParcels(flight, world, dt);
  checkRings(flight, world);
  checkBirds(flight, world, dt);
  checkGround(flight, world, upgrades);
}

function updateParcels(flight, world, dt) {
  for (const parcel of flight.parcels) {
    if (parcel.done) continue;
    parcel.alt -= 46 * dt;
    parcel.x += Math.sin(parcel.drift) * 26 * dt;
    parcel.y += Math.cos(parcel.drift) * 26 * dt;
    parcel.sway += dt * 3;
    if (parcel.alt <= 12) {
      parcel.done = true;
      const zone = world.drops.find((d) => !d.done
        && Math.hypot(d.x - parcel.x, d.y - parcel.y) < d.r);
      if (zone) {
        zone.done = true;
        flight.delivered += 1;
        flight.score += 120;
        say(flight, 'Parcel delivered — the village bells ring!');
      } else {
        flight.score += 10;
        say(flight, 'Parcel in the sea grass. The crabs send thanks.');
      }
    }
  }
  flight.parcels = flight.parcels.filter((p) => !p.done || flight.time - p.born < 2);
}

function checkRings(flight, world) {
  for (const ring of world.rings) {
    if (ring.hit || ring.missed) continue;
    const dist = Math.hypot(ring.x - flight.x, ring.y - flight.y);
    const altGap = Math.abs(ring.alt - flight.alt);
    if (dist < ring.r && altGap < ring.r * 0.95) {
      ring.hit = true;
      flight.ringsHit += 1;
      flight.combo += 1;
      flight.bestCombo = Math.max(flight.bestCombo, flight.combo);
      const bonus = 60 + flight.combo * 25;
      flight.score += bonus;
      say(flight, flight.combo >= 3 ? `Ring ${flight.combo} in a row — combo +${bonus}!` : `Through the ring! +${bonus}`);
    } else if (flight.y > ring.y + 420 && dist > ring.r * 2.2) {
      ring.missed = true;
      flight.combo = 0;
    }
  }
}

function checkBirds(flight, world, dt) {
  for (const bird of world.birds) {
    bird.phase += dt * 2.2;
    bird.x += Math.sin(bird.phase * 0.4) * bird.speed * dt;
    bird.y += Math.cos(bird.phase * 0.31) * bird.speed * dt;
    const dist = Math.hypot(bird.x - flight.x, bird.y - flight.y);
    if (dist < 46 && Math.abs(bird.alt - flight.alt) < 34 && flight.time - (bird.hitAt || -9) > 3) {
      bird.hitAt = flight.time;
      flight.hull -= 7;
      flight.speed -= 9;
      burst(flight, '#ffffff');
      say(flight, 'Bird strike! Feathers everywhere!');
    }
  }
}

function checkGround(flight, world, upgrades) {
  const ground = terrainHeight(world.islands, flight.x, flight.y);
  const runway = world.runway;
  const onStrip = Math.abs(flight.x - runway.x) < runway.width
    && Math.abs(flight.y - runway.y) < runway.length / 2;
  if (flight.alt > Math.max(ground, onStrip ? 6 : 0) + 4) return;

  const sink = -flight.vertical;
  const headingError = Math.min(
    Math.abs(wrapDeg(flight.heading - runway.heading)),
    Math.abs(wrapDeg(flight.heading - runway.heading - 180)),
  );
  if (onStrip && headingError < 38 && flight.speed < 150) {
    flight.landed = true;
    flight.alt = 8;
    if (sink < 26 && flight.speed < 105) flight.landingGrade = 'silk';
    else if (sink < 48) flight.landingGrade = 'firm';
    else if (sink < 78) flight.landingGrade = 'thump';
    else flight.landingGrade = 'bent';
    if (flight.landingGrade === 'bent') flight.hull -= 22;
    say(flight, `Touchdown: ${flight.landingGrade}!`);
  } else if (flight.alt <= ground + 4 || flight.alt <= 4) {
    if (flight.speed < 78 && sink < 40 && ground < 30) {
      flight.landed = true;
      flight.landingGrade = 'thump';
      flight.alt = Math.max(8, ground + 6);
      say(flight, 'Beached her gently. The mail is damp but alive.');
    } else {
      flight.crashed = true;
      flight.hull = Math.max(0, flight.hull - 55);
      burst(flight, '#ffb37a');
      say(flight, ground > 40 ? 'Into the hillside!' : 'Into the sea!');
    }
  }
  if (upgrades.wings && flight.landingGrade === 'thump') flight.landingGrade = 'firm';
}

export function dropParcel(flight, route) {
  if (flight.cargoLeft <= 0 || flight.landed || flight.crashed) return false;
  flight.cargoLeft -= 1;
  flight.parcels.push({
    x: flight.x, y: flight.y, alt: flight.alt - 14,
    drift: route.windDir * Math.PI / 180,
    sway: 0, done: false, born: flight.time,
    kind: route.cargo[route.cargo.length - flight.cargoLeft - 1] || 'letters',
  });
  say(flight, 'Parcel away — watch the lantern drift!');
  return true;
}

export function burst(flight, tint) {
  for (let i = 0; i < 22; i++) {
    flight.sparks.push({
      angle: Math.random() * Math.PI * 2,
      speed: 30 + Math.random() * 90,
      life: 0.7 + Math.random() * 0.6,
      tint,
    });
  }
}

export function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

export function wrapDeg(deg) {
  return ((deg % 360) + 360) % 360;
}
