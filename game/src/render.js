// Rendering SKYLANTERN POST: chase view, cockpit, instruments, route board.
// Everything is drawn with canvas paths — no images, no network, all original.

import { ROUTES, UPGRADES, WEATHERS, cargoById, PILOT_RANKS } from './config.js';
import { bearingTo } from './world.js';

const W = 1280;
const H = 720;

export function drawScene(ctx, state) {
  const weather = WEATHERS[state.route.weather];
  if (state.screen === 'routes') return drawRouteBoard(ctx, state, weather);
  drawSky(ctx, state, weather);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate(-state.flight.bank * Math.PI / 180 * 0.38);
  ctx.translate(-W / 2, -H / 2);
  drawSea(ctx, state, weather);
  drawWorldObjects(ctx, state, weather);
  ctx.restore();
  if (state.camera === 'cockpit') drawCockpit(ctx, state, weather);
  else drawMothwing(ctx, state);
  drawHud(ctx, state, weather);
  if (state.screen === 'title') drawTitle(ctx, state);
  if (state.screen === 'results') drawResults(ctx, state);
  if (state.screen === 'paused') drawPaused(ctx, state);
}

function project(state, x, y, alt) {
  const f = state.flight;
  const rad = f.heading * Math.PI / 180;
  const dx = x - f.x;
  const dy = y - f.y;
  const forward = dx * Math.sin(rad) + dy * Math.cos(rad);
  const right = dx * Math.cos(rad) - dy * Math.sin(rad);
  if (forward < 30) return null;
  const focal = 720;
  const horizon = 318 + f.pitch * 7;
  return {
    x: W / 2 + right * focal / forward,
    y: horizon + (f.alt - alt) * focal / forward,
    scale: focal / forward,
    forward,
  };
}

function drawSky(ctx, state, weather) {
  const grad = ctx.createLinearGradient(0, 0, 0, 430);
  grad.addColorStop(0, weather.skyTop);
  grad.addColorStop(0.55, weather.skyMid);
  grad.addColorStop(1, weather.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // Sun or moon with a soft halo, placed by route weather.
  const sunX = state.route.weather === 'night' ? 1050 : 980;
  const sunY = state.route.weather === 'noon' ? 105 : 205;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  halo.addColorStop(0, weather.sun);
  halo.addColorStop(0.25, 'rgba(255,230,170,0.45)');
  halo.addColorStop(1, 'rgba(255,230,170,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = weather.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, state.route.weather === 'night' ? 30 : 42, 0, Math.PI * 2);
  ctx.fill();
  if (state.route.weather === 'night' || state.route.weather === 'dusk') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 90; i++) {
      const sx = (i * 173) % W;
      const sy = (i * 97) % 300;
      ctx.fillRect(sx, sy, i % 5 === 0 ? 2.4 : 1.4, i % 5 === 0 ? 2.4 : 1.4);
    }
  }
  // Distant island silhouettes on the horizon.
  ctx.fillStyle = 'rgba(38,58,84,0.45)';
  for (let i = 0; i < 7; i++) {
    const bx = i * 205 - 60;
    const bh = 34 + (i * 37) % 58;
    ctx.beginPath();
    ctx.moveTo(bx, 348);
    ctx.quadraticCurveTo(bx + 90, 348 - bh * 1.7, bx + 210, 348);
    ctx.closePath();
    ctx.fill();
  }
}

function drawSea(ctx, state, weather) {
  const horizon = 318 + state.flight.pitch * 7;
  const grad = ctx.createLinearGradient(0, horizon, 0, H);
  grad.addColorStop(0, weather.sea);
  grad.addColorStop(1, weather.seaDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(-260, horizon, W + 520, H - horizon + 260);
  // Sun glitter path and moving wave flecks.
  ctx.fillStyle = 'rgba(255,240,200,0.20)';
  for (let i = 0; i < 46; i++) {
    const wy = horizon + 14 + ((i * 53 + state.time * 26) % 330);
    const spread = (wy - horizon) * 0.9;
    const wx = 980 + Math.sin(i * 7.3) * spread * 0.55;
    ctx.fillRect(wx, wy, 18 + (wy - horizon) * 0.16, 2.4);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const wy = horizon + 30 + ((i * 71 + state.time * 18) % 350);
    const wx = (i * 211) % (W + 200) - 100;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.quadraticCurveTo(wx + 26, wy - 5, wx + 56, wy);
    ctx.stroke();
  }
}

function drawWorldObjects(ctx, state, weather) {
  const items = [];
  for (const isl of state.world.islands) items.push({ kind: 'island', obj: isl, x: isl.x, y: isl.y, alt: 0 });
  for (const boat of state.world.boats) items.push({ kind: 'boat', obj: boat, x: boat.x, y: boat.y, alt: 0 });
  for (const drop of state.world.drops) items.push({ kind: 'drop', obj: drop, x: drop.x, y: drop.y, alt: 0 });
  items.push({ kind: 'runway', obj: state.world.runway, x: state.world.runway.x, y: state.world.runway.y, alt: 0 });
  for (const ring of state.world.rings) items.push({ kind: 'ring', obj: ring, x: ring.x, y: ring.y, alt: ring.alt });
  for (const cloud of state.world.clouds) items.push({ kind: 'cloud', obj: cloud, x: cloud.x, y: cloud.y, alt: cloud.alt });
  for (const bird of state.world.birds) items.push({ kind: 'bird', obj: bird, x: bird.x, y: bird.y, alt: bird.alt });
  for (const parcel of state.flight.parcels) items.push({ kind: 'parcel', obj: parcel, x: parcel.x, y: parcel.y, alt: parcel.alt });

  const projected = [];
  for (const item of items) {
    const p = project(state, item.x, item.y, item.alt);
    if (p && p.forward < 9000) projected.push({ ...item, p });
  }
  projected.sort((a, b) => b.p.forward - a.p.forward);
  for (const item of projected) {
    if (item.kind === 'island') drawIsland(ctx, state, item.obj, item.p, weather);
    else if (item.kind === 'boat') drawBoat(ctx, item.obj, item.p);
    else if (item.kind === 'drop') drawDropZone(ctx, state, item.obj, item.p);
    else if (item.kind === 'runway') drawRunway(ctx, state, item.obj);
    else if (item.kind === 'ring') drawRing(ctx, state, item.obj, item.p);
    else if (item.kind === 'cloud') drawCloud(ctx, item.obj, item.p, weather);
    else if (item.kind === 'bird') drawBird(ctx, state, item.obj, item.p);
    else if (item.kind === 'parcel') drawParcel(ctx, item.obj, item.p);
  }
}

function drawIsland(ctx, state, isl, p, weather) {
  const rw = isl.r * p.scale;
  if (rw < 4 || p.x < -rw * 1.6 || p.x > W + rw * 1.6) return;
  const rh = rw * 0.30;
  // Beach ring, then green interior.
  ctx.fillStyle = '#e8d29a';
  ellipse(ctx, p.x, p.y, rw, rh);
  const green = `rgb(${Math.round(52 + isl.green * 50)},${Math.round(118 + isl.green * 60)},62)`;
  ctx.fillStyle = state.route.weather === 'night' ? '#24402e' : green;
  ellipse(ctx, p.x, p.y - rh * 0.10, rw * 0.86, rh * 0.82);
  // Peaks with snow or lantern-lit crests.
  for (const peak of isl.peaks) {
    const pp = project(state, isl.x + peak.dx, isl.y + peak.dy, 0);
    if (!pp) continue;
    const pw = peak.w * pp.scale;
    const ph = peak.h * pp.scale * 1.15;
    if (pw < 3) continue;
    ctx.fillStyle = state.route.weather === 'night' ? '#2c3e50' : '#5d7a68';
    ctx.beginPath();
    ctx.moveTo(pp.x - pw, pp.y);
    ctx.lineTo(pp.x, pp.y - ph);
    ctx.lineTo(pp.x + pw, pp.y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.moveTo(pp.x - pw * 0.22, pp.y - ph * 0.78);
    ctx.lineTo(pp.x, pp.y - ph);
    ctx.lineTo(pp.x + pw * 0.22, pp.y - ph * 0.78);
    ctx.closePath();
    ctx.fill();
  }
  // Town houses with lit windows.
  if (rw > 46) {
    for (const house of isl.houses) {
      const hp = project(state, isl.x + house.dx, isl.y + house.dy, 8);
      if (!hp) continue;
      const s = Math.max(2, 26 * hp.scale);
      ctx.fillStyle = '#f2e3c2';
      ctx.fillRect(hp.x - s / 2, hp.y - s * 0.7, s, s * 0.7);
      ctx.fillStyle = house.roof > 0.5 ? '#b5533c' : '#7a4a63';
      ctx.beginPath();
      ctx.moveTo(hp.x - s * 0.62, hp.y - s * 0.7);
      ctx.lineTo(hp.x, hp.y - s * 1.25);
      ctx.lineTo(hp.x + s * 0.62, hp.y - s * 0.7);
      ctx.closePath();
      ctx.fill();
      if (house.lit) {
        ctx.fillStyle = '#ffd98a';
        ctx.fillRect(hp.x - s * 0.14, hp.y - s * 0.5, s * 0.28, s * 0.3);
      }
    }
  }
  if (isl.lighthouse && rw > 30) {
    const lp = project(state, isl.x + isl.r * 0.55, isl.y - isl.r * 0.3, 0);
    if (lp) {
      const lh = Math.max(10, 150 * lp.scale);
      ctx.fillStyle = '#f6f0e0';
      ctx.fillRect(lp.x - lh * 0.09, lp.y - lh, lh * 0.18, lh);
      ctx.fillStyle = '#c94f42';
      ctx.fillRect(lp.x - lh * 0.09, lp.y - lh * 0.72, lh * 0.18, lh * 0.16);
      ctx.fillRect(lp.x - lh * 0.09, lp.y - lh * 0.38, lh * 0.18, lh * 0.16);
      const beam = 0.5 + 0.5 * Math.sin(state.time * 1.4);
      ctx.fillStyle = `rgba(255,233,168,${0.25 + beam * 0.4})`;
      ctx.beginPath();
      ctx.arc(lp.x, lp.y - lh - 4, Math.max(3, lh * 0.10), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (rw > 130) {
    ctx.fillStyle = 'rgba(255,244,214,0.92)';
    ctx.font = '600 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(isl.name, p.x, p.y + rh + 20);
  }
}

function drawRunway(ctx, state, runway) {
  const corners = [
    [runway.x - runway.width, runway.y - runway.length / 2],
    [runway.x + runway.width, runway.y - runway.length / 2],
    [runway.x + runway.width, runway.y + runway.length / 2],
    [runway.x - runway.width, runway.y + runway.length / 2],
  ].map(([x, y]) => project(state, x, y, 4));
  if (corners.some((c) => !c)) return;
  ctx.fillStyle = '#3d4450';
  ctx.beginPath();
  ctx.moveTo(corners[0].x, corners[0].y);
  for (let i = 1; i < 4; i++) ctx.lineTo(corners[i].x, corners[i].y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffd98a';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Centreline dashes and threshold lanterns.
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const p = project(state, runway.x, runway.y - runway.length / 2 + t * runway.length, 5);
    if (!p) continue;
    ctx.fillStyle = '#ffffff';
    const s = Math.max(2, 30 * p.scale);
    ctx.fillRect(p.x - s * 0.08, p.y - s * 0.3, s * 0.16, s * 0.6);
  }
  for (let i = 0; i < 10; i++) {
    const t = i / 9;
    for (const side of [-1, 1]) {
      const p = project(state, runway.x + side * (runway.width + 26),
        runway.y - runway.length / 2 + t * runway.length, 10);
      if (!p) continue;
      ctx.fillStyle = '#ffb37a';
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(2, 13 * p.scale), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const label = project(state, runway.x, runway.y + runway.length / 2 + 160, 30);
  if (label && label.forward < 5200) {
    ctx.fillStyle = '#ffe9b8';
    ctx.font = '700 19px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${state.route.to} field — land here`, label.x, label.y);
  }
}

function drawRing(ctx, state, ring, p) {
  if (ring.hit || ring.missed) return;
  const next = state.world.rings.find((r) => !r.hit && !r.missed);
  const isNext = ring === next;
  const radius = Math.max(5, ring.r * p.scale);
  const pulse = 1 + Math.sin(state.time * 3.2) * 0.045;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(1, 0.94);
  ctx.strokeStyle = isNext ? '#ffd24a' : 'rgba(255,190,90,0.55)';
  ctx.lineWidth = Math.max(2.5, radius * 0.10);
  ctx.shadowColor = '#ffb347';
  ctx.shadowBlur = isNext ? 26 : 8;
  ctx.beginPath();
  ctx.arc(0, 0, radius * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  // Lantern beads around the hoop.
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + state.time * 0.35;
    ctx.fillStyle = i % 2 ? '#ff9d5c' : '#ffe9b8';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * radius * pulse, Math.sin(a) * radius * pulse,
      Math.max(1.8, radius * 0.055), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  if (isNext && p.forward < 4200) {
    ctx.fillStyle = '#fff3cf';
    ctx.font = '700 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`RING ${state.flight.ringsHit + 1} · ${Math.round(p.forward)} m`, p.x, p.y - radius - 14);
  }
}

function drawDropZone(ctx, state, drop, p) {
  if (drop.done) return;
  const rw = drop.r * p.scale;
  if (rw < 5) return;
  ctx.strokeStyle = 'rgba(159,232,192,0.9)';
  ctx.lineWidth = Math.max(2, rw * 0.045);
  ctx.setLineDash([10, 8]);
  ellipseStroke(ctx, p.x, p.y, rw, rw * 0.32);
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(159,232,192,0.14)';
  ellipse(ctx, p.x, p.y, rw, rw * 0.32);
  // Beacon of light so the village square reads from altitude.
  const beamH = Math.max(18, 260 * p.scale);
  const grad = ctx.createLinearGradient(0, p.y - beamH, 0, p.y);
  grad.addColorStop(0, 'rgba(159,232,192,0)');
  grad.addColorStop(1, 'rgba(159,232,192,0.35)');
  ctx.fillStyle = grad;
  ctx.fillRect(p.x - rw * 0.10, p.y - beamH, rw * 0.20, beamH);
  const cargo = cargoById(drop.label);
  ctx.fillStyle = '#eafff2';
  ctx.font = '700 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${cargo.glyph} drop: ${cargo.name}`, p.x, p.y - beamH - 8);
}

function drawBoat(ctx, boat, p) {
  const s = Math.max(3, 90 * p.scale);
  if (s < 4) return;
  ctx.fillStyle = '#6b4632';
  ctx.beginPath();
  ctx.moveTo(p.x - s, p.y);
  ctx.lineTo(p.x + s, p.y);
  ctx.lineTo(p.x + s * 0.6, p.y + s * 0.28);
  ctx.lineTo(p.x - s * 0.6, p.y + s * 0.28);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = boat.sail > 0.5 ? '#fff6e0' : '#ffd9a0';
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - s * 1.5);
  ctx.lineTo(p.x, p.y);
  ctx.lineTo(p.x + s * 0.85, p.y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.moveTo(p.x - s * 1.4, p.y + s * 0.34);
  ctx.lineTo(p.x + s * 1.4, p.y + s * 0.34);
  ctx.stroke();
}

function drawCloud(ctx, cloud, p, weather) {
  const w = Math.min(340, cloud.w * p.scale * 0.62);
  if (w < 14 || p.x < -w || p.x > W + w) return;
  if (weather.name === 'Squall line') ctx.fillStyle = 'rgba(70,84,98,0.78)';
  else if (weather.name === 'Star mail') ctx.fillStyle = 'rgba(120,140,180,0.42)';
  else if (weather.name === 'Lantern dusk') ctx.fillStyle = 'rgba(255,205,180,0.62)';
  else ctx.fillStyle = 'rgba(255,250,240,0.72)';
  for (let i = 0; i < 5; i++) {
    const cx = p.x + (i - 2) * w * 0.20;
    const cy = p.y + Math.sin(i * 2.1) * w * 0.045;
    ellipse(ctx, cx, cy, w * 0.26 * cloud.puff, w * 0.105 * cloud.puff);
  }
}

function drawBird(ctx, state, bird, p) {
  const s = Math.max(2.5, 30 * p.scale);
  const flap = Math.sin(state.time * 9 + bird.phase) * s * 0.55;
  ctx.strokeStyle = 'rgba(30,42,60,0.9)';
  ctx.lineWidth = Math.max(1.4, s * 0.14);
  ctx.beginPath();
  ctx.moveTo(p.x - s, p.y - flap);
  ctx.quadraticCurveTo(p.x - s * 0.3, p.y + s * 0.2, p.x, p.y);
  ctx.quadraticCurveTo(p.x + s * 0.3, p.y + s * 0.2, p.x + s, p.y - flap);
  ctx.stroke();
}

function drawParcel(ctx, parcel, p) {
  const s = Math.max(4, 42 * p.scale);
  ctx.strokeStyle = '#ffe9b8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y - s * 0.9, s * 0.85, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = cargoById(parcel.kind).tint;
  roundRect(ctx, p.x - s * 0.42, p.y - s * 0.4, s * 0.84, s * 0.8, 5);
  ctx.fill();
  ctx.fillStyle = '#3a2c1c';
  ctx.font = `700 ${Math.max(9, s * 0.5)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText(cargoById(parcel.kind).glyph, p.x, p.y + s * 0.22);
}

function drawMothwing(ctx, state) {
  const f = state.flight;
  const cx = W / 2;
  const cy = 492 - f.pitch * 2.4;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(f.bank * Math.PI / 180 * 0.72);
  // Lantern glow under the wings.
  const glow = ctx.createRadialGradient(0, 26, 10, 0, 26, 300);
  glow.addColorStop(0, 'rgba(255,190,100,0.34)');
  glow.addColorStop(1, 'rgba(255,190,100,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-320, -160, 640, 380);
  // Main wing, swept and cream with teal tips.
  ctx.fillStyle = '#f3e2b8';
  ctx.beginPath();
  ctx.moveTo(-292, 34);
  ctx.quadraticCurveTo(-150, -16, -34, -4);
  ctx.lineTo(34, -4);
  ctx.quadraticCurveTo(150, -16, 292, 34);
  ctx.quadraticCurveTo(150, 48, 34, 30);
  ctx.lineTo(-34, 30);
  ctx.quadraticCurveTo(-150, 48, -292, 34);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8a6b42';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#1f7a7d';
  ctx.beginPath();
  ctx.moveTo(-292, 34); ctx.quadraticCurveTo(-238, 12, -196, 4);
  ctx.quadraticCurveTo(-210, 34, -196, 44); ctx.quadraticCurveTo(-250, 46, -292, 34);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(292, 34); ctx.quadraticCurveTo(238, 12, 196, 4);
  ctx.quadraticCurveTo(210, 34, 196, 44); ctx.quadraticCurveTo(250, 46, 292, 34);
  ctx.fill();
  // Aileron lines and rivet rows.
  ctx.strokeStyle = 'rgba(122,90,54,0.55)';
  ctx.lineWidth = 2;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 70, 8);
    ctx.quadraticCurveTo(side * 170, -2, side * 262, 26);
    ctx.stroke();
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = '#8a6b42';
      ctx.beginPath();
      ctx.arc(side * (84 + i * 28), 20 - i * 0.6, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Fuselage, teal and brass.
  const body = ctx.createLinearGradient(-40, 0, 40, 0);
  body.addColorStop(0, '#175f63');
  body.addColorStop(0.5, '#2b9aa0');
  body.addColorStop(1, '#175f63');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -118);
  ctx.quadraticCurveTo(38, -70, 34, 18);
  ctx.quadraticCurveTo(30, 92, 12, 128);
  ctx.lineTo(-12, 128);
  ctx.quadraticCurveTo(-30, 92, -34, 18);
  ctx.quadraticCurveTo(-38, -70, 0, -118);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#0f4548';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Tail feathers.
  ctx.fillStyle = '#c94f42';
  ctx.beginPath();
  ctx.moveTo(-86, 128); ctx.quadraticCurveTo(0, 104, 86, 128);
  ctx.quadraticCurveTo(0, 146, -86, 128);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 84); ctx.lineTo(16, 140); ctx.lineTo(-16, 140);
  ctx.closePath();
  ctx.fill();
  // Cockpit glass, pilot, scarf in the slipstream.
  ctx.fillStyle = '#bfe8f2';
  ellipse(ctx, 0, -34, 24, 34);
  ctx.strokeStyle = '#8a6b42';
  ctx.lineWidth = 3;
  ellipseStroke(ctx, 0, -34, 24, 34);
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath();
  ctx.arc(0, -38, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6b4632';
  ctx.beginPath();
  ctx.arc(0, -46, 13.5, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c94f42';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(8, -26);
  ctx.quadraticCurveTo(44, -8 + Math.sin(state.time * 7) * 7, 74, 16 + Math.sin(state.time * 9) * 9);
  ctx.stroke();
  // Cargo lantern pods under each wing, lit while parcels remain.
  for (const side of [-1, 1]) {
    const lit = f.cargoLeft > 0;
    ctx.fillStyle = lit ? '#ffb37a' : '#7a6a55';
    roundRect(ctx, side * 128 - 17, 30, 34, 42, 12);
    ctx.fill();
    ctx.strokeStyle = '#8a6b42';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#fff3cf';
    ctx.font = '700 17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('✉', side * 128, 58);
  }
  // Wing-tip lights: red port, green starboard, white tail.
  for (const [x, tint] of [[-292, '#ff5a4a'], [292, '#57e88f'], [0, '#ffffff']]) {
    ctx.fillStyle = tint;
    ctx.shadowColor = tint;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(x, x === 0 ? 138 : 34, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  // Propeller disc at the nose.
  ctx.strokeStyle = 'rgba(240,240,230,0.55)';
  ctx.lineWidth = 5;
  ellipseStroke(ctx, 0, -122, 74, 15);
  ctx.restore();
  drawSparks(ctx, state, cx, cy);
}

function drawSparks(ctx, state, cx, cy) {
  for (const spark of state.flight.sparks) {
    const d = (0.9 - spark.life) * spark.speed * 2.2;
    ctx.fillStyle = spark.tint;
    ctx.globalAlpha = Math.max(0, spark.life);
    ctx.beginPath();
    ctx.arc(cx + Math.cos(spark.angle) * d, cy + Math.sin(spark.angle) * d, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawCockpit(ctx, state, weather) {
  const f = state.flight;
  // Windshield frame and nose.
  ctx.fillStyle = '#24303e';
  ctx.beginPath();
  ctx.moveTo(0, H); ctx.lineTo(0, 470);
  ctx.quadraticCurveTo(240, 520, 430, 548);
  ctx.lineTo(850, 548);
  ctx.quadraticCurveTo(1040, 520, 1280, 470);
  ctx.lineTo(1280, H);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8a6b42';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.quadraticCurveTo(240, 520, 430, 548);
  ctx.lineTo(850, 548);
  ctx.quadraticCurveTo(1040, 520, 1280, 470);
  ctx.stroke();
  // Nose cowling and spinning propeller.
  ctx.fillStyle = '#1f7a7d';
  ctx.beginPath();
  ctx.moveTo(560, 560);
  ctx.quadraticCurveTo(640, 486, 720, 560);
  ctx.lineTo(720, 600); ctx.lineTo(560, 600);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(245,245,235,0.6)';
  ctx.lineWidth = 7;
  ellipseStroke(ctx, 640, 512, 150, 26);
  ctx.fillStyle = '#c9a45c';
  ctx.beginPath();
  ctx.arc(640, 512, 15, 0, Math.PI * 2);
  ctx.fill();
  // Six lit brass gauges.
  const gauges = [
    ['ALT', Math.round(f.alt), f.alt / 900, 'ft'],
    ['SPEED', Math.round(f.speed), f.speed / 240, 'kt'],
    ['HDG', String(Math.round(f.heading)).padStart(3, '0'), f.heading / 360, '°'],
    ['FUEL', Math.round(f.fuel), f.fuel / f.fuelMax, '%'],
    ['HULL', Math.round(f.hull), f.hull / 100, '%'],
    ['WIND', Math.round(f.windNow), f.windNow / 30, 'kt'],
  ];
  gauges.forEach(([label, value, frac, unit], i) => {
    const gx = 352 + i * 116;
    const gy = 642;
    ctx.fillStyle = '#141c28';
    ctx.beginPath();
    ctx.arc(gx, gy, 50, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c9a45c';
    ctx.lineWidth = 4;
    ctx.stroke();
    for (let t = 0; t <= 10; t++) {
      const a = Math.PI * 0.75 + (t / 10) * Math.PI * 1.5;
      ctx.strokeStyle = '#e8d9ae';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(gx + Math.cos(a) * 37, gy + Math.sin(a) * 37);
      ctx.lineTo(gx + Math.cos(a) * 44, gy + Math.sin(a) * 44);
      ctx.stroke();
    }
    const needle = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
    ctx.strokeStyle = '#ff8f5c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + Math.cos(needle) * 35, gy + Math.sin(needle) * 35);
    ctx.stroke();
    ctx.fillStyle = '#ffe9b8';
    ctx.font = '700 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, gx, gy - 19);
    ctx.font = '700 17px Georgia, serif';
    ctx.fillText(`${value}${unit}`, gx, gy + 31);
  });
  // Artificial horizon ball, centre top of the panel.
  ctx.save();
  ctx.beginPath();
  ctx.arc(640, 586, 34, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(640, 586 + f.pitch * 1.4);
  ctx.rotate(-f.bank * Math.PI / 180);
  ctx.fillStyle = '#7db8dd';
  ctx.fillRect(-60, -60, 120, 60);
  ctx.fillStyle = '#8a6b42';
  ctx.fillRect(-60, 0, 120, 60);
  ctx.restore();
  ctx.strokeStyle = '#c9a45c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(640, 586, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'italic 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Mothwing K-7 · cockpit', 640, 566);
}

function drawHud(ctx, state, weather) {
  const f = state.flight;
  drawCompassTape(ctx, f);
  // Mission panel, top left.
  panel(ctx, 18, 58, 318, 148);
  ctx.fillStyle = '#ffe9b8';
  ctx.font = '700 19px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Route ${state.route.id}: ${state.route.name}`, 34, 88);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#f2e3c2';
  wrapText(ctx, state.route.brief, 34, 112, 288, 19, 2);
  ctx.font = '700 16px Georgia, serif';
  ctx.fillStyle = '#9fe8c0';
  ctx.fillText(`Rings ${f.ringsHit}/${state.route.rings}   Parcels ${f.delivered}/${state.route.drops}   Score ${f.score}`, 34, 168);
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(`Hold: ${state.route.cargo.map((id) => cargoById(id).glyph).join(' ')}  (${f.cargoLeft} aboard)`, 34, 192);
  // Speed and altitude tapes.
  drawTape(ctx, 24, 250, 'SPEED kt', Math.round(f.speed), f.speed / 240, '#8fd0ee');
  drawTape(ctx, W - 92, 250, 'ALT ft', Math.round(f.alt), f.alt / 900, '#ffd98a');
  // Bottom-left bars: throttle, fuel, hull (cockpit gauges carry these instead).
  if (state.camera !== 'cockpit') {
    panel(ctx, 18, 560, 252, 142);
    barRow(ctx, 34, 592, 'THROTTLE', f.throttle, '#ffb37a');
    barRow(ctx, 34, 628, 'FUEL', f.fuel / f.fuelMax, f.fuel < 22 ? '#ff5a4a' : '#9fe8c0');
    barRow(ctx, 34, 664, 'HULL', f.hull / 100, f.hull < 35 ? '#ff5a4a' : '#8fd0ee');
    ctx.fillStyle = '#f2e3c2';
    ctx.font = '14px Georgia, serif';
    ctx.fillText(`Wind ${Math.round(f.windNow)} kt from ${state.route.windDir}° · ${weather.name}`, 34, 694);
  }
  drawMinimap(ctx, state);
  // Next objective arrow.
  const target = nextTarget(state);
  if (target) {
    const bearing = bearingTo(f.x, f.y, target.x, target.y);
    const rel = ((bearing - f.heading + 540) % 360) - 180;
    const dist = Math.round(Math.hypot(target.x - f.x, target.y - f.y));
    ctx.save();
    ctx.translate(W / 2, 96);
    ctx.rotate(rel * Math.PI / 180);
    ctx.fillStyle = '#ffd24a';
    ctx.beginPath();
    ctx.moveTo(0, -20); ctx.lineTo(11, 8); ctx.lineTo(-11, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#fff3cf';
    ctx.font = '700 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${target.label} · ${dist} m`, W / 2, 136);
  }
  if (f.message && f.time - f.messageAt < 3.6) {
    ctx.fillStyle = 'rgba(16,24,43,0.72)';
    roundRect(ctx, W / 2 - 320, 152, 640, 40, 20);
    ctx.fill();
    ctx.fillStyle = '#ffe9b8';
    ctx.font = '700 19px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(f.message, W / 2, 179);
  }
  if (f.stalled && state.screen === 'flying') {
    ctx.fillStyle = Math.sin(state.time * 10) > 0 ? '#ff5a4a' : '#ffd24a';
    ctx.font = '900 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ STALL ⚠', W / 2, 238);
  }
  if (f.combo >= 2) {
    ctx.fillStyle = '#ffd24a';
    ctx.font = '900 25px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`COMBO ×${f.combo}`, W / 2, 272);
  }
}

function nextTarget(state) {
  const ring = state.world.rings.find((r) => !r.hit && !r.missed);
  if (ring) return { x: ring.x, y: ring.y, label: 'Next ring' };
  const drop = state.world.drops.find((d) => !d.done);
  if (drop && state.flight.cargoLeft > 0) return { x: drop.x, y: drop.y, label: 'Drop zone' };
  return { x: state.world.runway.x, y: state.world.runway.y, label: `${state.route.to} runway` };
}

function drawCompassTape(ctx, f) {
  panel(ctx, W / 2 - 260, 14, 520, 40);
  ctx.save();
  ctx.beginPath();
  ctx.rect(W / 2 - 252, 18, 504, 32);
  ctx.clip();
  ctx.font = '700 16px Georgia, serif';
  ctx.textAlign = 'center';
  const base = Math.round(f.heading / 15) * 15;
  for (let deg = -90; deg <= 90; deg += 15) {
    const heading = ((base + deg) % 360 + 360) % 360;
    const x = W / 2 + (base + deg - f.heading) * 2.8;
    const label = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' }[heading]
      || (heading % 30 === 0 ? String(heading / 10) : '');
    ctx.fillStyle = heading % 90 === 0 ? '#ffd24a' : '#f2e3c2';
    if (label) ctx.fillText(label, x, 40);
    ctx.fillRect(x - 1, 44, 2, 7);
  }
  ctx.restore();
  ctx.fillStyle = '#ff8f5c';
  ctx.beginPath();
  ctx.moveTo(W / 2, 52); ctx.lineTo(W / 2 - 8, 62); ctx.lineTo(W / 2 + 8, 62);
  ctx.closePath();
  ctx.fill();
}

function drawTape(ctx, x, y, label, value, frac, tint) {
  panel(ctx, x, y, 68, 238);
  ctx.fillStyle = tint;
  ctx.font = '700 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + 34, y + 24);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(x + 24, y + 38, 20, 150);
  const fillH = Math.max(0, Math.min(1, frac)) * 150;
  ctx.fillStyle = tint;
  ctx.fillRect(x + 24, y + 38 + 150 - fillH, 20, fillH);
  ctx.fillStyle = '#fff3cf';
  ctx.font = '900 24px Georgia, serif';
  ctx.fillText(String(value), x + 34, y + 222);
}

function barRow(ctx, x, y, label, frac, tint) {
  ctx.fillStyle = '#f2e3c2';
  ctx.font = '700 13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y + 4);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, x + 86, y - 9, 132, 14, 7);
  ctx.fill();
  ctx.fillStyle = tint;
  roundRect(ctx, x + 86, y - 9, Math.max(4, 132 * Math.max(0, Math.min(1, frac))), 14, 7);
  ctx.fill();
}

function drawMinimap(ctx, state) {
  const x = W - 238;
  const y = 500;
  const size = 202;
  panel(ctx, x, y, size, size);
  ctx.fillStyle = '#17324a';
  roundRect(ctx, x + 8, y + 8, size - 16, size - 16, 10);
  ctx.fill();
  ctx.save();
  roundRect(ctx, x + 8, y + 8, size - 16, size - 16, 10);
  ctx.clip();
  const map = (wx, wy) => [
    x + size / 2 + wx / 6800 * (size - 24),
    y + size / 2 - wy / 6800 * (size - 24),
  ];
  ctx.fillStyle = '#4d8f5f';
  for (const isl of state.world.islands) {
    const [mx, my] = map(isl.x, isl.y);
    if (mx < x || mx > x + size || my < y || my > y + size) continue;
    ctx.beginPath();
    ctx.arc(mx, my, Math.max(2, isl.r / 6800 * size), 0, Math.PI * 2);
    ctx.fill();
  }
  for (const ring of state.world.rings) {
    if (ring.hit || ring.missed) continue;
    const [mx, my] = map(ring.x, ring.y);
    ctx.strokeStyle = '#ffd24a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(mx, my, 5, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const drop of state.world.drops) {
    if (drop.done) continue;
    const [mx, my] = map(drop.x, drop.y);
    ctx.fillStyle = '#9fe8c0';
    ctx.fillRect(mx - 4, my - 4, 8, 8);
  }
  const [rx, ry] = map(state.world.runway.x, state.world.runway.y);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(rx - 3, ry - 10, 6, 20);
  const [px, py] = map(state.flight.x, state.flight.y);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(state.flight.heading * Math.PI / 180);
  ctx.fillStyle = '#ffb37a';
  ctx.beginPath();
  ctx.moveTo(0, -11); ctx.lineTo(7, 8); ctx.lineTo(-7, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.restore();
  ctx.fillStyle = '#ffe9b8';
  ctx.font = '700 13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('ARCHIPELAGO', x + 14, y + 24);
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(13,20,38,0.42)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.font = '900 84px Georgia, serif';
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 18;
  ctx.fillText('SKYLANTERN POST', W / 2, 168);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff3cf';
  ctx.font = 'italic 25px Georgia, serif';
  ctx.fillText('Dawn mail over the Lantern Archipelago — rings, parcels, weather, landings', W / 2, 210);
  panel(ctx, W / 2 - 430, 238, 860, 150);
  ctx.fillStyle = '#f2e3c2';
  ctx.font = '19px Georgia, serif';
  const lines = [
    'Fly the Mothwing K-7: thread glowing rings, drop lantern parcels on village squares,',
    'mind the wind, fuel and stall — then land her silk-soft on the destination field.',
    'Eight routes from first light to star mail. Earn coin, fit workshop upgrades,',
    'and become the archipelago’s lantern keeper.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, W / 2, 276 + i * 29));
  ctx.fillStyle = '#ffd24a';
  ctx.font = '900 27px Georgia, serif';
  ctx.fillText('Press ENTER for the route board', W / 2, 452);
  ctx.fillStyle = '#e8d9ae';
  ctx.font = '17px Georgia, serif';
  ctx.fillText('Arrows pitch & bank · R/F throttle · Space drop parcel · C chase/cockpit · P pause', W / 2, 486);
}

function drawRouteBoard(ctx, state, weather) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#1d2a4a');
  grad.addColorStop(0.6, '#7a4a63');
  grad.addColorStop(1, '#e8906f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // Parchment chart of the archipelago behind the board.
  ctx.fillStyle = 'rgba(242,227,194,0.16)';
  for (let i = 0; i < 18; i++) {
    ellipse(ctx, (i * 211) % W, 90 + (i * 137) % 540, 46 + (i * 29) % 70, 20 + (i * 17) % 26);
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b8';
  ctx.font = '900 46px Georgia, serif';
  ctx.fillText('✉  THE ROUTE BOARD  ✉', W / 2, 62);
  ctx.font = 'italic 19px Georgia, serif';
  ctx.fillStyle = '#fff3cf';
  ctx.fillText(`Coin ${state.coins} · Rank: ${PILOT_RANKS[Math.min(PILOT_RANKS.length - 1, state.unlocked - 1)]} · ↑↓ choose route · Enter fly · U workshop`, W / 2, 94);
  ROUTES.forEach((route, i) => {
    const x = 56 + (i % 4) * 298;
    const y = 122 + Math.floor(i / 4) * 208;
    const locked = route.id > state.unlocked;
    const selected = i === state.selected;
    ctx.fillStyle = selected ? 'rgba(255,217,138,0.96)' : 'rgba(20,30,52,0.88)';
    roundRect(ctx, x, y, 278, 188, 16);
    ctx.fill();
    ctx.strokeStyle = selected ? '#fff3cf' : '#8a6b42';
    ctx.lineWidth = selected ? 4 : 2;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = selected ? '#3a2c1c' : '#ffe9b8';
    ctx.font = '900 19px Georgia, serif';
    ctx.fillText(`${route.id}. ${route.from} → ${route.to}`, x + 16, y + 32);
    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = selected ? '#5a4632' : '#d9e4ee';
    ctx.fillText(`${WEATHERS[route.weather].name} · wind ${route.wind} kt`, x + 16, y + 58);
    ctx.fillText(`◎ ${route.rings} rings · ✉ ${route.drops} drops · par ${route.par}s`, x + 16, y + 82);
    ctx.fillText(route.cargo.map((id) => `${cargoById(id).glyph} ${cargoById(id).name.split(' ').pop()}`).join(' · '),
      x + 16, y + 106);
    wrapText(ctx, locked ? 'Locked — finish the route before this one.' : route.brief,
      x + 16, y + 132, 246, 19, 3);
    if (state.best[route.id]) {
      ctx.fillStyle = selected ? '#1f7a7d' : '#9fe8c0';
      ctx.font = '700 15px Georgia, serif';
      ctx.fillText(`Best score ${state.best[route.id]}`, x + 16, y + 176);
    }
  });
  // Workshop strip.
  panel(ctx, 56, 556, 1168, 132);
  ctx.fillStyle = '#ffe9b8';
  ctx.font = '900 20px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(state.workshop ? 'WORKSHOP — press 1–6 to fit an upgrade (U to close)' : 'WORKSHOP — press U to spend coin on the Mothwing', 76, 588);
  UPGRADES.forEach((upgrade, i) => {
    const x = 76 + i * 194;
    const owned = state.upgrades[upgrade.id];
    ctx.fillStyle = owned ? '#9fe8c0' : '#f2e3c2';
    ctx.font = '700 15px Georgia, serif';
    ctx.fillText(`${i + 1}. ${upgrade.name}`, x, 620);
    ctx.font = '13px Georgia, serif';
    ctx.fillStyle = owned ? '#9fe8c0' : '#d9c9a0';
    ctx.fillText(owned ? 'FITTED ✓' : `${upgrade.cost} coin`, x, 642);
    wrapText(ctx, upgrade.note, x, 662, 178, 16, 2);
  });
}

function drawResults(ctx, state) {
  const f = state.flight;
  const r = state.results;
  ctx.fillStyle = 'rgba(13,20,38,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 340, 118, 680, 470);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.font = '900 44px Georgia, serif';
  ctx.fillText(f.crashed ? 'THE MAIL GOES DOWN' : 'ROUTE COMPLETE', W / 2, 184);
  ctx.fillStyle = '#fff3cf';
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText(`${state.route.name} · ${WEATHERS[state.route.weather].name}`, W / 2, 218);
  const rows = [
    ['Rings threaded', `${f.ringsHit} / ${state.route.rings}`, `${r.ringPay} coin`],
    ['Parcels delivered', `${f.delivered} / ${state.route.drops}`, `${r.cargoPay} coin`],
    ['Landing', f.crashed ? 'wreck' : f.landingGrade, `${r.landingPay} coin`],
    ['Best ring combo', `×${f.bestCombo}`, ''],
    ['Flight time', `${Math.round(f.time)}s (par ${state.route.par}s)`, ''],
    ['Hull remaining', `${Math.max(0, Math.round(f.hull))}%`, ''],
    ['Score', String(f.score), `+${r.total} coin`],
  ];
  rows.forEach(([label, value, pay], i) => {
    const y = 268 + i * 40;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#d9e4ee';
    ctx.font = '19px Georgia, serif';
    ctx.fillText(label, W / 2 - 290, y);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9b8';
    ctx.font = '700 20px Georgia, serif';
    ctx.fillText(value, W / 2 + 60, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#9fe8c0';
    ctx.fillText(pay, W / 2 + 290, y);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd24a';
  ctx.font = '900 24px Georgia, serif';
  ctx.fillText('ENTER — back to the route board', W / 2, 562);
}

function drawPaused(ctx, state) {
  ctx.fillStyle = 'rgba(13,20,38,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b8';
  ctx.font = '900 52px Georgia, serif';
  ctx.fillText('PAUSED — kettle on', W / 2, 330);
  ctx.font = '20px Georgia, serif';
  ctx.fillText('P resume · C camera · Q abandon route', W / 2, 374);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(16,24,43,0.78)';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(201,164,92,0.75)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2);
  ctx.fill();
}

function ellipseStroke(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2);
  ctx.stroke();
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines += 1;
      line = word;
      if (lines >= maxLines) return;
    } else {
      line = test;
    }
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
}
