// Enemy catalogue. `moves` is the intent pattern the player plans around:
// attack (amount x hits), block, buff (+Fervor), weaken (player Weak), soot
// (shuffle Soot into the discard pile). Intents are always shown before they land.
export const ENEMY_DEFS = {
  'cinder-imp': {
    name: 'Cinder Imp', hp: [24, 30], art: 'imp', hue: 16,
    moves: [
      { kind: 'attack', amount: 6, hits: 1, label: 'Jab' },
      { kind: 'attack', amount: 4, hits: 2, label: 'Twin Jab' },
      { kind: 'block', amount: 6, label: 'Curl Up' },
    ],
  },
  'soot-hound': {
    name: 'Soot Hound', hp: [28, 36], art: 'hound', hue: 260,
    moves: [
      { kind: 'attack', amount: 8, hits: 1, label: 'Maul' },
      { kind: 'soot', amount: 1, label: 'Shake Soot' },
      { kind: 'attack', amount: 5, hits: 2, label: 'Snap Snap' },
    ],
  },
  'wax-widow': {
    name: 'Wax Widow', hp: [34, 42], art: 'widow', hue: 45,
    moves: [
      { kind: 'weaken', amount: 1, label: 'Dim the Wick' },
      { kind: 'attack', amount: 9, hits: 1, label: 'Wax Spike' },
      { kind: 'block', amount: 9, label: 'Melt and Harden' },
    ],
  },
  'chain-ringer': {
    name: 'Chain Ringer', hp: [40, 48], art: 'ringer', hue: 200,
    moves: [
      { kind: 'buff', amount: 1, label: 'Wind the Chain' },
      { kind: 'attack', amount: 7, hits: 2, label: 'Chain Swing' },
      { kind: 'attack', amount: 13, hits: 1, label: 'Overhead Toll' },
    ],
  },
  'gloom-moth': {
    name: 'Gloom Moth', hp: [22, 28], art: 'moth', hue: 285,
    moves: [
      { kind: 'attack', amount: 3, hits: 3, label: 'Wing Buffet' },
      { kind: 'weaken', amount: 1, label: 'Dust Veil' },
      { kind: 'attack', amount: 10, hits: 1, label: 'Dive' },
    ],
  },
  'ash-acolyte': {
    name: 'Ash Acolyte', hp: [32, 40], art: 'acolyte', hue: 100,
    moves: [
      { kind: 'block', amount: 8, label: 'Ash Mantle' },
      { kind: 'attack', amount: 8, hits: 1, label: 'Censer Swing' },
      { kind: 'buff', amount: 1, label: 'Chant' },
    ],
  },
  'furnace-brute': {
    name: 'Furnace Brute', hp: [72, 82], art: 'brute', hue: 8, elite: true,
    moves: [
      { kind: 'attack', amount: 14, hits: 1, label: 'Furnace Fist' },
      { kind: 'block', amount: 12, label: 'Bank the Coals' },
      { kind: 'attack', amount: 6, hits: 3, label: 'Ember Flurry' },
      { kind: 'buff', amount: 2, label: 'Stoke Rage' },
    ],
  },
  'bell-wraith': {
    name: 'Bell Wraith', hp: [62, 72], art: 'wraith', hue: 190, elite: true,
    moves: [
      { kind: 'soot', amount: 2, label: 'Muffled Peal' },
      { kind: 'attack', amount: 11, hits: 2, label: 'Ghost Tolls' },
      { kind: 'weaken', amount: 2, label: 'Hollow Note' },
    ],
  },
  'hollow-bell': {
    name: 'The Hollow Bell', hp: [150, 150], art: 'bell', hue: 42, boss: true,
    moves: [
      { kind: 'attack', amount: 12, hits: 2, label: 'Double Peal' },
      { kind: 'soot', amount: 2, label: 'Ashen Resonance' },
      { kind: 'attack', amount: 24, hits: 1, label: 'The Final Toll' },
      { kind: 'block', amount: 16, label: 'Bronze Silence' },
      { kind: 'buff', amount: 2, label: 'Gather the Echoes' },
    ],
  },
};

// Which packs can appear on a normal / elite map node, by depth.
export function encounterFor(rng, type, row) {
  if (type === 'boss') return ['hollow-bell'];
  if (type === 'elite') return [rng() < 0.5 ? 'furnace-brute' : 'bell-wraith'];
  const early = [['cinder-imp'], ['soot-hound'], ['cinder-imp', 'gloom-moth']];
  const mid = [['wax-widow'], ['chain-ringer'], ['ash-acolyte', 'cinder-imp'], ['gloom-moth', 'gloom-moth'], ['soot-hound', 'ash-acolyte']];
  const late = [['chain-ringer', 'wax-widow'], ['ash-acolyte', 'gloom-moth', 'cinder-imp'], ['chain-ringer', 'soot-hound']];
  const table = row <= 1 ? early : row <= 4 ? mid : late;
  return table[Math.floor(rng() * table.length)];
}

export const RELICS = {
  'ember-heart': { name: 'Ember Heart', glyph: '❤️‍🔥', text: '+8 Max HP. Heal 8 now.' },
  'brass-key': { name: 'Brass Key', glyph: '🗝️', text: 'Gain 1 Energy on turn 1 of each combat.' },
  'soot-lens': { name: 'Soot Lens', glyph: '🔍', text: 'Your Burn applies +1.' },
  'ward-stone': { name: 'Ward Stone', glyph: '🪨', text: 'Start each combat with 6 Block.' },
  'coin-purse': { name: 'Coin Purse', glyph: '👛', text: 'Gain 25% more gold.' },
  'bell-rope': { name: 'Bell Rope', glyph: '🪢', text: 'Draw 1 extra card on turn 1.' },
  'iron-lung': { name: 'Iron Lung', glyph: '🫁', text: 'Heal 2 HP after each combat.' },
  'echo-charm': { name: 'Echo Charm', glyph: '🐚', text: 'The first Attack each combat deals +4 damage.' },
};
