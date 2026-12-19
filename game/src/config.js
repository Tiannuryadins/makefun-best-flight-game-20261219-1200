// SKYLANTERN POST — routes, cargo, weather and workshop upgrades.
// One dawn mail plane, eight island routes, a hold full of glowing parcels.

export const PLANE_NAME = 'Mothwing K-7';
export const HOME_FIELD = 'Emberwick Field';

export const CARGO_KINDS = [
  { id: 'letters', name: 'Love letters', glyph: '✉', weight: 1, fragile: 0, pay: 40, tint: '#ffd98a' },
  { id: 'lanterns', name: 'Paper lanterns', glyph: '◍', weight: 2, fragile: 2, pay: 70, tint: '#ff9d5c' },
  { id: 'medicine', name: 'Fever medicine', glyph: '✚', weight: 2, fragile: 1, pay: 95, tint: '#9fe8c0' },
  { id: 'seeds', name: 'Rain seeds', glyph: '❀', weight: 3, fragile: 0, pay: 80, tint: '#b7e38a' },
  { id: 'clockwork', name: 'Clockwork hearts', glyph: '⚙', weight: 4, fragile: 3, pay: 130, tint: '#d9c2ff' },
  { id: 'soup', name: 'Hot soup urns', glyph: '♨', weight: 3, fragile: 2, pay: 85, tint: '#ffb3a0' },
  { id: 'maps', name: 'Fresh sea charts', glyph: '✦', weight: 1, fragile: 1, pay: 60, tint: '#a8d8ff' },
  { id: 'kites', name: 'Festival kites', glyph: '◆', weight: 2, fragile: 2, pay: 75, tint: '#ff8fb2' },
];

export const WEATHERS = {
  dawn:   { name: 'First light', skyTop: '#2e4a7a', skyMid: '#e8906f', skyLow: '#ffd9a0', sea: '#2f6f8f', seaDeep: '#1d4e68', sun: '#fff0c0', fog: 0.10 },
  noon:   { name: 'Trade-wind noon', skyTop: '#3d8fd1', skyMid: '#8fd0ee', skyLow: '#eaf7ff', sea: '#2e8fb8', seaDeep: '#1b6a94', sun: '#ffffff', fog: 0.04 },
  dusk:   { name: 'Lantern dusk', skyTop: '#33254f', skyMid: '#b5536b', skyLow: '#ffb37a', sea: '#33506e', seaDeep: '#1f3550', sun: '#ffb37a', fog: 0.14 },
  storm:  { name: 'Squall line', skyTop: '#2b3542', skyMid: '#5a6b7a', skyLow: '#9db3ba', sea: '#33525e', seaDeep: '#203a44', sun: '#d8e4e8', fog: 0.30 },
  night:  { name: 'Star mail', skyTop: '#0b1026', skyMid: '#1d2a4a', skyLow: '#3a4a6e', sea: '#16283e', seaDeep: '#0d1a2c', sun: '#eef2ff', fog: 0.08 },
  golden: { name: 'Golden hour', skyTop: '#4a5a8f', skyMid: '#e8a35c', skyLow: '#ffe3ae', sea: '#3a7a8f', seaDeep: '#26586e', sun: '#ffe9b8', fog: 0.07 },
};

export const ROUTES = [
  { id: 1, name: 'Emberwick → Gullrest', from: 'Emberwick', to: 'Gullrest', weather: 'dawn',
    rings: 5, drops: 2, wind: 4, windDir: 70, cargo: ['letters', 'lanterns'], par: 150,
    brief: 'Wake the gulls. Thread the harbour rings, drop the letters, land soft.' },
  { id: 2, name: 'Gullrest → Saltmarsh', from: 'Gullrest', to: 'Saltmarsh', weather: 'noon',
    rings: 6, drops: 2, wind: 7, windDir: 110, cargo: ['medicine', 'maps'], par: 175,
    brief: 'Fever medicine for the marsh clinic. The trade wind pushes you sideways.' },
  { id: 3, name: 'Saltmarsh → Kitefall', from: 'Saltmarsh', to: 'Kitefall', weather: 'golden',
    rings: 7, drops: 3, wind: 6, windDir: 40, cargo: ['kites', 'letters', 'seeds'], par: 210,
    brief: 'Festival kites, fragile as moths. Bank gently or the spars snap.' },
  { id: 4, name: 'Kitefall → Brinewatch', from: 'Kitefall', to: 'Brinewatch', weather: 'storm',
    rings: 6, drops: 2, wind: 13, windDir: 150, cargo: ['soup', 'medicine'], par: 200,
    brief: 'A squall line sits on the strait. Gusts shove the Mothwing off line.' },
  { id: 5, name: 'Brinewatch → Owlharbour', from: 'Brinewatch', to: 'Owlharbour', weather: 'dusk',
    rings: 8, drops: 3, wind: 8, windDir: 95, cargo: ['lanterns', 'lanterns', 'letters'], par: 240,
    brief: 'Lantern dusk: every window below is lit for your arrival.' },
  { id: 6, name: 'Owlharbour → Clocktide', from: 'Owlharbour', to: 'Clocktide', weather: 'night',
    rings: 8, drops: 3, wind: 9, windDir: 20, cargo: ['clockwork', 'maps', 'medicine'], par: 270,
    brief: 'Star mail. Clockwork hearts tick in the hold; fly by instrument and ring-glow.' },
  { id: 7, name: 'Clocktide → Emberwick', from: 'Clocktide', to: 'Emberwick', weather: 'dawn',
    rings: 9, drops: 3, wind: 11, windDir: 180, cargo: ['seeds', 'soup', 'kites'], par: 300,
    brief: 'The long way home, heavy hold, headwind all the way.' },
  { id: 8, name: 'The Festival Circuit', from: 'Emberwick', to: 'Emberwick', weather: 'golden',
    rings: 12, drops: 4, wind: 10, windDir: 85, cargo: ['lanterns', 'kites', 'clockwork', 'letters'], par: 380,
    brief: 'Every island, every bell. The whole archipelago watches the Mothwing.' },
];

export const UPGRADES = [
  { id: 'engine', name: 'Brassheart engine', cost: 220, note: '+18% thrust, climbs out of a stall sooner' },
  { id: 'tank', name: 'Long tank', cost: 180, note: '+35% fuel for the long routes' },
  { id: 'wings', name: 'Gull wings', cost: 200, note: 'Slower stall, gentler turns, kinder landings' },
  { id: 'hold', name: 'Padded hold', cost: 150, note: 'Fragile cargo survives hard banks and bumps' },
  { id: 'lamp', name: 'Lantern lamp', cost: 120, note: 'Rings and drop zones glow through fog and night' },
  { id: 'rudder', name: 'Storm rudder', cost: 190, note: 'Gusts push half as hard' },
];

export const PILOT_RANKS = [
  'Post fledgling', 'Harbour hopper', 'Ring threader', 'Dawn courier',
  'Storm postman', 'Lantern keeper', 'Archipelago ace', 'Mothwing legend',
];

export function cargoById(id) {
  return CARGO_KINDS.find((c) => c.id === id) || CARGO_KINDS[0];
}

export function routePay(route, delivered, ringsHit, landingGrade) {
  const cargoPay = route.cargo.slice(0, delivered)
    .reduce((sum, id) => sum + cargoById(id).pay, 0);
  const ringPay = ringsHit * 12;
  const landingPay = { silk: 60, firm: 35, thump: 15, bent: 0, wreck: 0 }[landingGrade] || 0;
  return { cargoPay, ringPay, landingPay, total: cargoPay + ringPay + landingPay };
}
