// The card catalogue for Toll of the Hollow Bell. Every card is data: combat.js
// interprets the fields, render.js draws them. `up` overrides fields when upgraded.
export const CARD_DEFS = {
  // --- starter deck ---
  toll: { name: 'Toll', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy', damage: 6, glyph: '🔔', hue: 38, text: 'Deal 6 damage.', up: { damage: 9, text: 'Deal 9 damage.' } },
  ward: { name: 'Ward', cost: 1, type: 'skill', rarity: 'starter', target: 'self', block: 5, glyph: '🛡️', hue: 210, text: 'Gain 5 Block.', up: { block: 8, text: 'Gain 8 Block.' } },
  kindle: { name: 'Kindle', cost: 1, type: 'skill', rarity: 'starter', target: 'enemy', burn: 3, glyph: '🕯️', hue: 18, text: 'Apply 3 Burn. Burn deals damage each enemy turn, then fades by 1.', up: { burn: 5, text: 'Apply 5 Burn.' } },
  'second-wind': { name: 'Second Wind', cost: 1, type: 'skill', rarity: 'starter', target: 'self', draw: 2, glyph: '🌬️', hue: 160, text: 'Draw 2 cards.', up: { draw: 3, text: 'Draw 3 cards.' } },

  // --- commons ---
  'ember-lash': { name: 'Ember Lash', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', damage: 4, burn: 2, glyph: '🔥', hue: 14, text: 'Deal 4 damage. Apply 2 Burn.', up: { damage: 6, burn: 3, text: 'Deal 6 damage. Apply 3 Burn.' } },
  'double-toll': { name: 'Double Toll', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', damage: 3, hits: 2, glyph: '🎐', hue: 44, text: 'Deal 3 damage twice.', up: { damage: 4, text: 'Deal 4 damage twice.' } },
  'iron-chime': { name: 'Iron Chime', cost: 1, type: 'skill', rarity: 'common', target: 'self', block: 7, draw: 1, glyph: '⛓️', hue: 220, text: 'Gain 7 Block. Draw 1 card.', up: { block: 10, text: 'Gain 10 Block. Draw 1 card.' } },
  'cinder-fan': { name: 'Cinder Fan', cost: 1, type: 'attack', rarity: 'common', target: 'all', damage: 4, glyph: '🪭', hue: 26, text: 'Deal 4 damage to ALL enemies.', up: { damage: 6, text: 'Deal 6 damage to ALL enemies.' } },
  hush: { name: 'Hush', cost: 1, type: 'skill', rarity: 'common', target: 'enemy', weak: 2, block: 4, glyph: '🤫', hue: 265, text: 'Apply 2 Weak. Gain 4 Block.', up: { weak: 3, block: 6, text: 'Apply 3 Weak. Gain 6 Block.' } },
  stoke: { name: 'Stoke', cost: 0, type: 'skill', rarity: 'common', target: 'self', energy: 1, exhaust: true, glyph: '♨️', hue: 8, text: 'Gain 1 Energy. Exhaust.', up: { energy: 2, text: 'Gain 2 Energy. Exhaust.' } },
  peal: { name: 'Peal', cost: 2, type: 'attack', rarity: 'common', target: 'enemy', damage: 11, glyph: '📣', hue: 50, text: 'Deal 11 damage.', up: { damage: 15, text: 'Deal 15 damage.' } },
  'grave-ward': { name: 'Grave Ward', cost: 2, type: 'skill', rarity: 'common', target: 'self', block: 13, glyph: '🪦', hue: 200, text: 'Gain 13 Block.', up: { block: 17, text: 'Gain 17 Block.' } },
  'last-toll': { name: 'Last Toll', cost: 0, type: 'attack', rarity: 'common', target: 'enemy', damage: 3, killEnergy: 1, glyph: '⚰️', hue: 280, text: 'Deal 3 damage. If it kills, gain 1 Energy.', up: { damage: 5, text: 'Deal 5 damage. If it kills, gain 1 Energy.' } },

  // --- uncommons ---
  fervor: { name: 'Fervor', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', strength: 1, glyph: '💪', hue: 350, text: 'Gain 1 Fervor. Attacks deal +1 damage.', up: { strength: 2, text: 'Gain 2 Fervor. Attacks deal +2 damage.' } },
  'crack-the-mould': { name: 'Crack the Mould', cost: 1, type: 'skill', rarity: 'uncommon', target: 'enemy', cracked: 2, glyph: '💥', hue: 32, text: 'Apply 2 Cracked. Cracked enemies take 50% more damage.', up: { cracked: 3, text: 'Apply 3 Cracked.' } },
  bellfall: { name: 'Bellfall', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', damage: 15, glyph: '🏋️', hue: 40, text: 'Deal 15 damage.', up: { damage: 20, text: 'Deal 20 damage.' } },
  'ash-veil': { name: 'Ash Veil', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', blockPerBurn: 2, block: 4, glyph: '🌫️', hue: 190, text: 'Gain 4 Block, plus 2 per Burn on all enemies.', up: { block: 6, blockPerBurn: 3, text: 'Gain 6 Block, plus 3 per Burn on all enemies.' } },
  'quick-hands': { name: 'Quick Hands', cost: 0, type: 'skill', rarity: 'uncommon', target: 'self', draw: 2, exhaust: true, glyph: '🃏', hue: 150, text: 'Draw 2 cards. Exhaust.', up: { draw: 3, text: 'Draw 3 cards. Exhaust.' } },
  mend: { name: 'Mend', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', heal: 5, exhaust: true, glyph: '🧵', hue: 120, text: 'Heal 5 HP. Exhaust.', up: { heal: 8, text: 'Heal 8 HP. Exhaust.' } },
  'echoing-strike': { name: 'Echoing Strike', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', damage: 5, damagePerPlayed: 2, glyph: '🔁', hue: 300, text: 'Deal 5 damage, +2 for each card played this turn.', up: { damage: 7, text: 'Deal 7 damage, +2 for each card played this turn.' } },
  'spark-shower': { name: 'Spark Shower', cost: 1, type: 'attack', rarity: 'uncommon', target: 'all', damage: 2, hits: 3, glyph: '✨', hue: 46, text: 'Deal 2 damage to ALL enemies 3 times.', up: { damage: 3, text: 'Deal 3 damage to ALL enemies 3 times.' } },
  'tollkeeper-stance': { name: 'Tollkeeper Stance', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', power: 'stance', glyph: '🧘', hue: 205, text: 'At the start of your turn, gain 3 Block.', up: { cost: 0, text: 'At the start of your turn, gain 3 Block.' } },

  // --- rares ---
  'heavy-clapper': { name: 'Heavy Clapper', cost: 3, type: 'attack', rarity: 'rare', target: 'enemy', damage: 24, glyph: '🔨', hue: 36, text: 'Deal 24 damage.', up: { damage: 32, text: 'Deal 32 damage.' } },
  'bulwark-slam': { name: 'Bulwark Slam', cost: 2, type: 'attack', rarity: 'rare', target: 'enemy', damageFromBlock: true, glyph: '🧱', hue: 215, text: 'Deal damage equal to your Block.', up: { cost: 1, text: 'Deal damage equal to your Block.' } },
  'pyre-offering': { name: 'Pyre Offering', cost: 0, type: 'skill', rarity: 'rare', target: 'self', selfDamage: 3, energy: 2, draw: 2, exhaust: true, glyph: '🩸', hue: 0, text: 'Lose 3 HP. Gain 2 Energy. Draw 2 cards. Exhaust.', up: { draw: 3, text: 'Lose 3 HP. Gain 2 Energy. Draw 3 cards. Exhaust.' } },
  'kindling-heart': { name: 'Kindling Heart', cost: 2, type: 'power', rarity: 'rare', target: 'self', power: 'kindling', glyph: '❤️‍🔥', hue: 12, text: 'At the start of your turn, apply 1 Burn to ALL enemies.', up: { cost: 1, text: 'At the start of your turn, apply 1 Burn to ALL enemies.' } },
  'sundering-peal': { name: 'Sundering Peal', cost: 2, type: 'attack', rarity: 'rare', target: 'all', damage: 8, cracked: 1, glyph: '🌋', hue: 22, text: 'Deal 8 damage to ALL enemies. Apply 1 Cracked to all.', up: { damage: 11, cracked: 2, text: 'Deal 11 damage to ALL enemies. Apply 2 Cracked to all.' } },
  'wardens-oath': { name: "Warden's Oath", cost: 3, type: 'power', rarity: 'rare', target: 'self', power: 'oath', glyph: '👑', hue: 48, text: 'Gain 1 extra Energy at the start of each turn.', up: { cost: 2, text: 'Gain 1 extra Energy at the start of each turn.' } },

  // --- status / curse shuffled in by enemies ---
  soot: { name: 'Soot', cost: -1, type: 'status', rarity: 'status', target: 'self', unplayable: true, glyph: '🌑', hue: 0, text: 'Unplayable. Clogs your hand until discarded.', up: {} },
};

export function starterDeck() {
  return [
    ...Array(4).fill('toll'), ...Array(4).fill('ward'), 'kindle', 'second-wind',
  ].map((id) => ({ id, up: false }));
}

export function rewardPool() {
  return Object.keys(CARD_DEFS).filter((id) => ['common', 'uncommon', 'rare'].includes(CARD_DEFS[id].rarity));
}

// The effective card (upgrades applied) the UI and combat both read.
export function cardView(card) {
  const def = CARD_DEFS[card.id];
  if (!card.up) return { ...def, id: card.id, up: false };
  return { ...def, ...def.up, id: card.id, up: true, name: `${def.name}+` };
}

export function rollRewardCards(rng, count = 3) {
  const pool = rewardPool();
  const weighted = [];
  for (const id of pool) {
    const r = CARD_DEFS[id].rarity;
    const w = r === 'common' ? 6 : r === 'uncommon' ? 3 : 1;
    for (let i = 0; i < w; i++) weighted.push(id);
  }
  const out = [];
  while (out.length < count) {
    const id = weighted[Math.floor(rng() * weighted.length)];
    if (!out.includes(id)) out.push(id);
  }
  return out;
}
