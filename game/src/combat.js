// Pure combat + run logic. No DOM here: main.js renders the state and feeds
// clicks in, tests drive it directly. Every action returns animation events
// ({type:'damage'|'block'|'burn'|..., who, amount}) for the renderer.
import { starterDeck, cardView } from './cards.js';
import { ENEMY_DEFS, encounterFor } from './enemies.js';
import { generateMap } from './map.js';
import { mulberry32, shuffle, intBetween } from './random.js';

export function newRun(seed) {
  const rng = mulberry32(seed);
  return {
    seed, rng,
    hp: 68, maxHp: 68, gold: 60,
    deck: starterDeck(),
    relics: [],
    map: generateMap(rng),
    at: null, visited: [],
    fightsWon: 0, cardsPlayed: 0, over: null,
  };
}

export function hasRelic(run, id) { return run.relics.includes(id); }

function makeEnemy(rng, defId) {
  const def = ENEMY_DEFS[defId];
  const hp = intBetween(rng, def.hp[0], def.hp[1]);
  return {
    defId, name: def.name, art: def.art, hue: def.hue, boss: !!def.boss, elite: !!def.elite,
    hp, maxHp: hp, block: 0, burn: 0, weak: 0, cracked: 0, strength: 0,
    moveIndex: Math.floor(rng() * def.moves.length), intent: null,
  };
}

function rollIntent(enemy) {
  const def = ENEMY_DEFS[enemy.defId];
  enemy.intent = { ...def.moves[enemy.moveIndex % def.moves.length] };
  enemy.moveIndex += 1;
}

export function startCombat(run, enemyIds) {
  const combat = {
    run, turn: 1, result: null,
    playerHp: run.hp, block: hasRelic(run, 'ward-stone') ? 6 : 0,
    strength: 0, weak: 0, powers: [],
    energy: 3 + (hasRelic(run, 'brass-key') ? 1 : 0), maxEnergy: 3,
    drawPile: shuffle(run.rng, run.deck.map((c) => ({ ...c }))),
    hand: [], discard: [], exhaustPile: [],
    enemies: enemyIds.map((id) => makeEnemy(run.rng, id)),
    playedThisTurn: 0, firstAttackUsed: false,
    log: [],
  };
  for (const e of combat.enemies) rollIntent(e);
  drawCards(combat, 5 + (hasRelic(run, 'bell-rope') ? 1 : 0));
  return combat;
}

export function drawCards(combat, count) {
  for (let i = 0; i < count; i++) {
    if (combat.drawPile.length === 0) {
      if (combat.discard.length === 0) return;
      combat.drawPile = shuffle(combat.run.rng, combat.discard);
      combat.discard = [];
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

export function legalTargets(combat, card) {
  const view = cardView(card);
  if (view.target !== 'enemy') return [];
  return combat.enemies.map((e, i) => (e.hp > 0 ? i : -1)).filter((i) => i >= 0);
}

function damageEnemy(combat, enemy, raw, events, source) {
  let amount = raw;
  if (enemy.cracked > 0) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  const dealt = amount - blocked;
  enemy.hp = Math.max(0, enemy.hp - dealt);
  events.push({ type: 'damage', who: enemy, amount: dealt, blocked, source });
  if (enemy.hp === 0) events.push({ type: 'death', who: enemy });
  return dealt;
}

function damagePlayer(combat, raw, events) {
  const blocked = Math.min(combat.block, raw);
  combat.block -= blocked;
  const dealt = raw - blocked;
  combat.playerHp = Math.max(0, combat.playerHp - dealt);
  events.push({ type: 'player-damage', amount: dealt, blocked });
  return dealt;
}

export function playCard(combat, handIndex, targetIndex) {
  if (combat.result) throw new Error('combat is over');
  const card = combat.hand[handIndex];
  if (!card) throw new Error('no such card');
  const view = cardView(card);
  if (view.unplayable) throw new Error('unplayable');
  if (view.cost > combat.energy) throw new Error('not enough energy');
  if (view.target === 'enemy' && (targetIndex == null || !combat.enemies[targetIndex] || combat.enemies[targetIndex].hp <= 0)) {
    throw new Error('needs a living target');
  }
  const events = [];
  combat.energy -= view.cost;
  combat.hand.splice(handIndex, 1);
  combat.playedThisTurn += 1;
  combat.run.cardsPlayed += 1;
  const targets = view.target === 'all'
    ? combat.enemies.filter((e) => e.hp > 0)
    : view.target === 'enemy' ? [combat.enemies[targetIndex]] : [];

  if (view.damage != null || view.damageFromBlock) {
    let base = view.damageFromBlock ? combat.block : view.damage;
    if (view.damagePerPlayed) base += view.damagePerPlayed * (combat.playedThisTurn - 1);
    if (view.type === 'attack') {
      base += combat.strength;
      if (combat.weak > 0) base = Math.floor(base * 0.75);
      if (!combat.firstAttackUsed && hasRelic(combat.run, 'echo-charm')) base += 4;
      combat.firstAttackUsed = true;
    }
    const hits = view.hits || 1;
    for (const enemy of targets) {
      for (let h = 0; h < hits && enemy.hp > 0; h++) {
        damageEnemy(combat, enemy, base, events, view.name);
      }
      if (view.killEnergy && enemy.hp === 0) combat.energy += view.killEnergy;
    }
  }
  const burnBonus = hasRelic(combat.run, 'soot-lens') ? 1 : 0;
  for (const enemy of targets) {
    if (enemy.hp <= 0) continue;
    if (view.burn) { enemy.burn += view.burn + burnBonus; events.push({ type: 'burn', who: enemy, amount: view.burn + burnBonus }); }
    if (view.weak) { enemy.weak += view.weak; events.push({ type: 'weak', who: enemy, amount: view.weak }); }
    if (view.cracked) { enemy.cracked += view.cracked; events.push({ type: 'cracked', who: enemy, amount: view.cracked }); }
  }
  if (view.block || view.blockPerBurn) {
    const totalBurn = combat.enemies.reduce((s, e) => s + (e.hp > 0 ? e.burn : 0), 0);
    const gain = (view.block || 0) + (view.blockPerBurn || 0) * totalBurn;
    combat.block += gain;
    events.push({ type: 'block', amount: gain });
  }
  if (view.strength) { combat.strength += view.strength; events.push({ type: 'strength', amount: view.strength }); }
  if (view.power) { combat.powers.push(view.power); events.push({ type: 'power', power: view.power }); }
  if (view.energy) combat.energy += view.energy;
  if (view.selfDamage) { // pierces block: HP loss, not an attack
    combat.playerHp = Math.max(0, combat.playerHp - view.selfDamage);
    events.push({ type: 'player-damage', amount: view.selfDamage, blocked: 0 });
  }
  if (view.heal) {
    combat.playerHp = Math.min(combat.run.maxHp, combat.playerHp + view.heal);
    events.push({ type: 'heal', amount: view.heal });
  }
  if (view.draw) drawCards(combat, view.draw);

  if (view.exhaust || view.type === 'power') combat.exhaustPile.push(card);
  else combat.discard.push(card);
  checkEnd(combat, events);
  return events;
}

function checkEnd(combat, events) {
  if (combat.enemies.every((e) => e.hp <= 0)) {
    combat.result = 'won';
    events.push({ type: 'won' });
  } else if (combat.playerHp <= 0) {
    combat.result = 'lost';
    events.push({ type: 'lost' });
  }
}

// Enemy phase, then a fresh player turn. Returns events for animation.
export function endTurn(combat) {
  if (combat.result) return [];
  const events = [];
  combat.discard.push(...combat.hand);
  combat.hand = [];
  for (const enemy of combat.enemies) {
    if (enemy.hp <= 0) continue;
    if (enemy.burn > 0) {
      enemy.hp = Math.max(0, enemy.hp - enemy.burn);
      events.push({ type: 'damage', who: enemy, amount: enemy.burn, blocked: 0, source: 'Burn' });
      enemy.burn -= 1;
      if (enemy.hp === 0) { events.push({ type: 'death', who: enemy }); continue; }
    }
    const intent = enemy.intent;
    enemy.block = 0;
    if (intent.kind === 'attack') {
      let amount = intent.amount + enemy.strength;
      if (enemy.weak > 0) amount = Math.floor(amount * 0.75);
      for (let h = 0; h < (intent.hits || 1); h++) damagePlayer(combat, amount, events);
    } else if (intent.kind === 'block') {
      enemy.block += intent.amount;
      events.push({ type: 'enemy-block', who: enemy, amount: intent.amount });
    } else if (intent.kind === 'buff') {
      enemy.strength += intent.amount;
      events.push({ type: 'enemy-buff', who: enemy, amount: intent.amount });
    } else if (intent.kind === 'weaken') {
      combat.weak += intent.amount;
      events.push({ type: 'player-weak', amount: intent.amount });
    } else if (intent.kind === 'soot') {
      for (let i = 0; i < intent.amount; i++) combat.discard.push({ id: 'soot', up: false });
      events.push({ type: 'soot', who: enemy, amount: intent.amount });
    }
    if (enemy.weak > 0) enemy.weak -= 1;
    if (enemy.cracked > 0) enemy.cracked -= 1;
    rollIntent(enemy);
    if (combat.playerHp <= 0) break;
  }
  checkEnd(combat, events);
  if (combat.result) return events;
  // New player turn: block falls, powers tick, energy refills, draw 5.
  combat.turn += 1;
  combat.block = 0;
  if (combat.weak > 0) combat.weak -= 1;
  combat.playedThisTurn = 0;
  combat.energy = combat.maxEnergy + (combat.powers.includes('oath') ? 1 : 0);
  if (combat.powers.includes('stance')) combat.block += 3;
  if (combat.powers.includes('kindling')) {
    for (const e of combat.enemies) if (e.hp > 0) e.burn += 1;
  }
  drawCards(combat, 5);
  return events;
}

export function combatForNode(run, node) {
  return startCombat(run, encounterFor(run.rng, node.type, node.row));
}

export function goldReward(run, nodeType) {
  const base = nodeType === 'elite' ? intBetween(run.rng, 35, 55) : intBetween(run.rng, 14, 28);
  return hasRelic(run, 'coin-purse') ? Math.floor(base * 1.25) : base;
}
