// Tests for the pure game logic: cards, combat, map. Run: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARD_DEFS, starterDeck, rewardPool, cardView } from '../game/src/cards.js';
import { ENEMY_DEFS } from '../game/src/enemies.js';
import { newRun, startCombat, playCard, endTurn, legalTargets } from '../game/src/combat.js';
import { generateMap, reachableNodes } from '../game/src/map.js';
import { mulberry32 } from '../game/src/random.js';

test('starter deck has 10 cards, all defined', () => {
  const deck = starterDeck();
  assert.equal(deck.length, 10);
  for (const c of deck) assert.ok(CARD_DEFS[c.id], c.id);
});

test('reward pool is deep: 20+ distinct cards with costs 0-3', () => {
  const pool = rewardPool();
  assert.ok(pool.length >= 20, `pool ${pool.length}`);
  for (const id of pool) {
    const d = CARD_DEFS[id];
    assert.ok(d.cost >= 0 && d.cost <= 3, id);
    assert.ok(d.text.length > 8, id);
  }
});

test('upgraded card view is stronger or cheaper', () => {
  const base = cardView({ id: 'toll', up: false });
  const up = cardView({ id: 'toll', up: true });
  assert.ok(up.damage > base.damage);
  assert.match(up.name, /\+$/);
});

test('new run: full HP, map ends at a boss, first row reachable', () => {
  const run = newRun(42);
  assert.equal(run.hp, run.maxHp);
  const boss = run.map.nodes.filter((n) => n.type === 'boss');
  assert.equal(boss.length, 1);
  assert.equal(boss[0].row, run.map.rows - 1);
  assert.ok(reachableNodes(run.map, null).length >= 2);
});

test('map is a connected road: every node reaches the boss', () => {
  for (const seed of [1, 7, 99, 12345]) {
    const map = generateMap(mulberry32(seed));
    const byId = new Map(map.nodes.map((n) => [n.id, n]));
    for (const n of map.nodes) {
      if (n.type === 'boss') continue;
      assert.ok(n.next.length >= 1, `${seed} ${n.id} dead end`);
      for (const id of n.next) assert.equal(byId.get(id).row, n.row + 1);
    }
  }
});

test('combat opens with hand of 5, 3 energy, intents showing', () => {
  const run = newRun(7);
  const c = startCombat(run, ['cinder-imp', 'soot-hound']);
  assert.equal(c.hand.length, 5);
  assert.equal(c.energy, 3);
  assert.equal(c.enemies.length, 2);
  for (const e of c.enemies) assert.ok(e.intent && e.intent.kind, 'intent');
});

test('playing an attack spends energy and damages through block first', () => {
  const run = newRun(7);
  const c = startCombat(run, ['cinder-imp']);
  c.hand = [{ id: 'toll', up: false }];
  c.energy = 3;
  c.enemies[0].block = 4;
  const hpBefore = c.enemies[0].hp;
  const events = playCard(c, 0, 0);
  assert.equal(c.energy, 2);
  assert.equal(c.enemies[0].block, 0);
  assert.equal(c.enemies[0].hp, hpBefore - 2); // 6 damage, 4 eaten by block
  assert.ok(events.some((e) => e.type === 'damage'));
  assert.equal(c.discard.length, 1);
});

test('cannot play a card you cannot afford or without a target', () => {
  const run = newRun(7);
  const c = startCombat(run, ['cinder-imp']);
  c.hand = [{ id: 'bellfall', up: false }];
  c.energy = 1;
  assert.throws(() => playCard(c, 0, 0), /energy/);
  c.energy = 3;
  assert.throws(() => playCard(c, 0, null), /target/);
});

test('weak cuts enemy attack, cracked amplifies damage taken', () => {
  const run = newRun(3);
  const c = startCombat(run, ['cinder-imp']);
  c.enemies[0].intent = { kind: 'attack', amount: 10, hits: 1 };
  c.enemies[0].weak = 1;
  c.block = 0;
  const hp = c.playerHp;
  endTurn(c);
  assert.equal(c.playerHp, hp - 7); // 10 * 0.75 floored
  const c2 = startCombat(newRun(3), ['cinder-imp']);
  c2.hand = [{ id: 'toll', up: false }];
  c2.enemies[0].cracked = 2;
  c2.enemies[0].block = 0;
  const ehp = c2.enemies[0].hp;
  playCard(c2, 0, 0);
  assert.equal(c2.enemies[0].hp, ehp - 9); // 6 * 1.5
});

test('burn ticks at enemy turn start and then fades by one', () => {
  const c = startCombat(newRun(5), ['soot-hound']);
  c.enemies[0].burn = 4;
  c.enemies[0].intent = { kind: 'block', amount: 5 };
  const hp = c.enemies[0].hp;
  endTurn(c);
  assert.equal(c.enemies[0].hp, hp - 4);
  assert.equal(c.enemies[0].burn, 3);
});

test('end turn discards hand, redraws, refills energy, rolls new intent', () => {
  const c = startCombat(newRun(11), ['cinder-imp']);
  c.energy = 0;
  endTurn(c);
  assert.equal(c.energy, 3);
  assert.equal(c.hand.length, 5);
  assert.equal(c.turn, 2);
  assert.ok(c.enemies[0].intent.kind);
});

test('killing every enemy wins the combat; player death loses', () => {
  const c = startCombat(newRun(11), ['cinder-imp']);
  c.enemies[0].hp = 3;
  c.hand = [{ id: 'toll', up: false }];
  playCard(c, 0, 0);
  assert.equal(c.result, 'won');
  const c2 = startCombat(newRun(11), ['cinder-imp']);
  c2.playerHp = 2;
  c2.block = 0;
  c2.enemies[0].intent = { kind: 'attack', amount: 9, hits: 1 };
  endTurn(c2);
  assert.equal(c2.result, 'lost');
});

test('draw pile reshuffles discard when empty', () => {
  const c = startCombat(newRun(11), ['cinder-imp']);
  c.drawPile = [];
  c.discard = [{ id: 'toll', up: false }, { id: 'ward', up: false }];
  c.hand = [];
  endTurn(c);
  assert.equal(c.hand.length, 2);
});

test('every enemy def has an intent pattern and art key', () => {
  for (const [id, d] of Object.entries(ENEMY_DEFS)) {
    assert.ok(d.hp[0] > 0 && d.hp[1] >= d.hp[0], id);
    assert.ok(d.moves.length >= 2, id);
    assert.ok(d.art, id);
  }
  assert.ok(ENEMY_DEFS['hollow-bell'].boss);
});

test('legalTargets only lists living enemies for attacks', () => {
  const c = startCombat(newRun(2), ['cinder-imp', 'soot-hound']);
  c.enemies[1].hp = 0;
  assert.deepEqual(legalTargets(c, { id: 'toll', up: false }), [0]);
  assert.deepEqual(legalTargets(c, { id: 'ward', up: false }), []);
});
