// Toll of the Hollow Bell — a roguelike deckbuilder. Screen flow and input.
// Climb the bell tower: pick rooms on the map, fight with a hand of cards and
// 3 Energy, read enemy intents, draft a card after every fight, kill the Bell.
import { newRun, startCombat, playCard, endTurn, combatForNode, goldReward, hasRelic } from './combat.js';
import { cardView, rollRewardCards, CARD_DEFS } from './cards.js';
import { RELICS } from './enemies.js';
import { reachableNodes } from './map.js';
import { cardHtml, enemyHtml, topBarHtml, mapHtml, deckOverlayHtml } from './render.js';
import { statusChips } from './art.js';
import { sfx } from './audio.js';

const app = document.getElementById('app');
const params = new URLSearchParams(location.search);
let run = null;
let screen = 'title';
let combat = null;
let selected = null; // hand index awaiting an enemy target
let pending = null; // reward / shop / event payload
let message = '';

function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

function show(html) { app.innerHTML = html; bindDeckButton(); }
function bindDeckButton() {
  const btn = document.getElementById('deck-btn');
  if (btn && run) btn.onclick = () => {
    app.insertAdjacentHTML('beforeend', deckOverlayHtml(run));
    document.getElementById('deck-close').onclick = () => document.getElementById('deck-overlay').remove();
  };
}

// ---------- title ----------
function showTitle() {
  screen = 'title';
  show(`<div class="title-screen">
    <div class="title-bell">🔔</div>
    <h1>Toll of the<br>Hollow Bell</h1>
    <p class="tagline">A roguelike deckbuilder. Climb the bell tower, draft cards after every fight,
    read each enemy's <b>intent</b> before it lands, and silence the Bell at the top — or die trying, differently every run.</p>
    <div class="howto">
      <span>🃏 Hand of 5 · ⚡ 3 Energy a turn</span><span>⚔️ Intents show the next hit</span>
      <span>🗺️ Choose your road: fights, elites, rests, shops</span><span>🔥 Burn · 💧 Weak · 💥 Cracked combos</span>
    </div>
    <button class="big-btn" id="start-btn">▶ Begin the climb</button>
    <p class="hint">Mouse: click a card, then click its target. Keys 1–9 play cards, Enter ends the turn.</p>
  </div>`);
  document.getElementById('start-btn').onclick = () => {
    run = newRun((Math.random() * 1e9) | 0);
    sfx.bell();
    showMap();
  };
}

// ---------- map ----------
function showMap() {
  screen = 'map'; combat = null; selected = null;
  const reachable = reachableNodes(run.map, run.at);
  show(`${topBarHtml(run)}<main>${mapHtml(run, reachable)}</main>`);
  app.querySelectorAll('.map-node.reachable').forEach((el) => {
    el.addEventListener('click', () => enterNode(el.dataset.node));
  });
}

function enterNode(id) {
  const node = run.map.nodes.find((n) => n.id === id);
  run.at = id; run.visited.push(id); node.done = true;
  if (node.type === 'fight' || node.type === 'elite' || node.type === 'boss') {
    combat = combatForNode(run, node);
    message = node.type === 'boss' ? 'The Hollow Bell wakes. Read its intent — survive the Final Toll.'
      : 'Enemies telegraph their next move above their heads. Plan around it.';
    showCombat();
  } else if (node.type === 'rest') showRest();
  else if (node.type === 'shop') showShop();
  else if (node.type === 'event') showEvent();
  else if (node.type === 'treasure') showTreasure();
}

// ---------- combat ----------
function playerPanelHtml() {
  const orbs = Array.from({ length: Math.max(combat.maxEnergy, combat.energy) }, (_, i) =>
    `<span class="orb ${i < combat.energy ? 'orb-full' : 'orb-empty'}">⚡</span>`).join('');
  const pct = Math.max(0, Math.round((combat.playerHp / run.maxHp) * 100));
  return `<div class="player-panel" id="player-panel">
    <div class="player-face">🧕</div>
    <div class="player-name">The Tollkeeper</div>
    <div class="hpbar hpbar-player"><div class="hpfill" style="width:${pct}%"></div>
      <span class="hptext">❤️ ${combat.playerHp} / ${run.maxHp}</span></div>
    <div class="chips">${statusChips(combat)}${combat.powers.map((p) => `<span class="chip chip-power">✦ ${p}</span>`).join('')}</div>
    <div class="energy-row"><span class="energy-label">ENERGY ${combat.energy}/${combat.maxEnergy}</span>${orbs}</div>
  </div>`;
}

function showCombat(floaters = []) {
  screen = 'combat';
  const targeting = selected != null;
  const hand = combat.hand.map((card, i) => {
    const v = cardView(card);
    return cardHtml(card, {
      index: i, playable: !v.unplayable && v.cost <= combat.energy,
      selected: selected === i, dim: v.unplayable || v.cost > combat.energy,
    });
  }).join('');
  show(`${topBarHtml(run, `<span class="stat">Turn ${combat.turn}</span>`)}
  <main class="combat">
    <div class="battlefield">
      ${playerPanelHtml()}
      <div class="enemies">${combat.enemies.map((e, i) => enemyHtml(e, i, targeting && e.hp > 0)).join('')}</div>
    </div>
    <div class="combat-message">${esc(message)}${targeting ? ' <b>Choose a target →</b>' : ''}</div>
    <div class="hand-row">
      <div class="pile">🂠<span>Draw<br>${combat.drawPile.length}</span></div>
      <div class="hand">${hand || '<p class="hint">No cards in hand.</p>'}</div>
      <div class="pile">🗑️<span>Discard<br>${combat.discard.length}</span></div>
      <button class="end-turn" id="end-turn">END<br>TURN ⏎</button>
    </div>
  </main>`);
  app.querySelectorAll('.card[data-hand]').forEach((el) => {
    el.addEventListener('click', () => clickCard(Number(el.dataset.hand)));
  });
  app.querySelectorAll('.enemy.targetable').forEach((el) => {
    el.addEventListener('click', () => doPlay(selected, Number(el.dataset.enemy)));
  });
  document.getElementById('end-turn').onclick = doEndTurn;
  for (const f of floaters) spawnFloater(f);
}

function spawnFloater({ who, text, cls }) {
  const host = who === 'player'
    ? document.getElementById('player-panel')
    : app.querySelector(`[data-enemy="${combat.enemies.indexOf(who)}"]`);
  if (!host) return;
  const el = document.createElement('div');
  el.className = `floater ${cls}`;
  el.textContent = text;
  el.style.left = `${38 + Math.random() * 24}%`;
  host.appendChild(el);
  setTimeout(() => el.remove(), 1400);
}

function eventsToFloaters(events) {
  const out = [];
  for (const e of events) {
    if (e.type === 'damage') out.push({ who: e.who, text: e.blocked ? `-${e.amount} 🛡️${e.blocked}` : `-${e.amount}`, cls: 'floater-damage' });
    if (e.type === 'player-damage' && e.amount > 0) out.push({ who: 'player', text: `-${e.amount}`, cls: 'floater-hurt' });
    if (e.type === 'block') out.push({ who: 'player', text: `🛡️ +${e.amount}`, cls: 'floater-block' });
    if (e.type === 'burn') out.push({ who: e.who, text: `🔥 Burn ${e.amount}`, cls: 'floater-burn' });
    if (e.type === 'heal') out.push({ who: 'player', text: `❤️ +${e.amount}`, cls: 'floater-heal' });
    if (e.type === 'death') out.push({ who: e.who, text: '💀', cls: 'floater-damage' });
  }
  return out;
}

function clickCard(i) {
  const card = combat.hand[i];
  if (!card) return;
  const v = cardView(card);
  if (v.unplayable || v.cost > combat.energy) { message = v.unplayable ? 'Soot cannot be played — it just clogs your hand.' : 'Not enough Energy for that card.'; showCombat(); return; }
  if (v.target === 'enemy') { selected = selected === i ? null : i; showCombat(); return; }
  doPlay(i, null);
}

function doPlay(i, target) {
  const name = cardView(combat.hand[i]).name;
  let events;
  try { events = playCard(combat, i, target); } catch (err) { message = err.message; showCombat(); return; }
  selected = null;
  sfx.play();
  if (events.some((e) => e.type === 'damage')) sfx.hit();
  message = `Played ${name}.`;
  afterCombatAction(events);
}

function doEndTurn() {
  selected = null;
  const events = endTurn(combat);
  if (events.some((e) => e.type === 'player-damage' && e.amount > 0)) sfx.hurt();
  message = `Turn ${combat.turn}. New hand drawn — check the intents.`;
  afterCombatAction(events);
}

function afterCombatAction(events) {
  run.hp = combat.playerHp;
  if (combat.result === 'won') return showReward();
  if (combat.result === 'lost') return showDefeat();
  showCombat(eventsToFloaters(events));
}

// ---------- rewards & rooms ----------
function grantRelic(id) {
  run.relics.push(id);
  if (id === 'ember-heart') { run.maxHp += 8; run.hp = Math.min(run.maxHp, run.hp + 8); }
}
function unownedRelics() { return Object.keys(RELICS).filter((id) => !hasRelic(run, id)); }

function showReward() {
  screen = 'reward';
  const node = run.map.nodes.find((n) => n.id === run.at);
  run.fightsWon += 1;
  if (hasRelic(run, 'iron-lung')) run.hp = Math.min(run.maxHp, run.hp + 2);
  if (node.type === 'boss') return showVictory();
  const gold = goldReward(run, node.type);
  run.gold += gold;
  const choices = rollRewardCards(run.rng, 3);
  const relicChoices = node.type === 'elite' ? unownedRelics().slice(0, 2) : [];
  pending = { choices, relicChoices, pickedRelic: relicChoices.length === 0 };
  sfx.win();
  show(`${topBarHtml(run)}<main class="center-screen">
    <h2>🏆 Victory! <span class="gold">+${gold} 🪙</span></h2>
    ${relicChoices.length ? `<p class="hint">Elite slain — take a relic:</p>
      <div class="choice-row">${relicChoices.map((id) => `<button class="relic-choice" data-relic="${id}">
        <span class="relic-glyph">${RELICS[id].glyph}</span><b>${RELICS[id].name}</b><span>${RELICS[id].text}</span></button>`).join('')}</div>` : ''}
    <p class="hint">Draft 1 card into your deck (${run.deck.length} cards) — or skip to stay lean:</p>
    <div class="choice-row">${choices.map((id) => cardHtml({ id, up: false }, { attrs: `data-reward="${id}"` })).join('')}</div>
    <button class="ghost-btn" id="skip-reward">Skip card →</button>
  </main>`);
  app.querySelectorAll('[data-relic]').forEach((el) => el.onclick = () => {
    grantRelic(el.dataset.relic); pending.pickedRelic = true;
    el.classList.add('picked'); message = '';
  });
  app.querySelectorAll('[data-reward]').forEach((el) => el.onclick = () => {
    run.deck.push({ id: el.dataset.reward, up: false });
    showMap();
  });
  document.getElementById('skip-reward').onclick = showMap;
}

function showRest() {
  screen = 'rest';
  const heal = Math.floor(run.maxHp * 0.3);
  show(`${topBarHtml(run)}<main class="center-screen">
    <h2>🏕️ A quiet landing</h2>
    <p class="hint">The bell is silent here. Rest, or hone a card for the road ahead.</p>
    <div class="choice-row">
      <button class="room-choice" id="rest-heal"><span>❤️</span><b>Rest</b><span>Heal ${heal} HP</span></button>
      <button class="room-choice" id="rest-upgrade"><span>⬆️</span><b>Hone</b><span>Upgrade a card</span></button>
    </div></main>`);
  document.getElementById('rest-heal').onclick = () => { run.hp = Math.min(run.maxHp, run.hp + heal); showMap(); };
  document.getElementById('rest-upgrade').onclick = () => {
    const upgradable = run.deck.map((c, i) => [c, i]).filter(([c]) => !c.up && CARD_DEFS[c.id].rarity !== 'status');
    show(`${topBarHtml(run)}<main class="center-screen"><h2>⬆️ Choose a card to upgrade</h2>
      <div class="deck-grid">${upgradable.map(([c, i]) => cardHtml(c, { attrs: `data-upgrade="${i}"` })).join('')}</div></main>`);
    app.querySelectorAll('[data-upgrade]').forEach((el) => el.onclick = () => {
      run.deck[Number(el.dataset.upgrade)].up = true; sfx.bell(); showMap();
    });
  };
}

function showShop() {
  screen = 'shop';
  const prices = { common: 45, uncommon: 70, rare: 110 };
  if (!pending || pending.shopFor !== run.at) {
    pending = { shopFor: run.at, stock: rollRewardCards(run.rng, 3).map((id) => ({ id, price: prices[CARD_DEFS[id].rarity], sold: false })) };
  }
  show(`${topBarHtml(run)}<main class="center-screen">
    <h2>🛒 The Candle-Merchant</h2><p class="hint">Gold is no use to the dead. You have 🪙 ${run.gold}.</p>
    <div class="choice-row">${pending.stock.map((s, i) => `<div class="shop-slot">
      ${cardHtml({ id: s.id, up: false }, { dim: s.sold || run.gold < s.price, attrs: `data-buy="${i}"` })}
      <div class="price">${s.sold ? 'SOLD' : `🪙 ${s.price}`}</div></div>`).join('')}</div>
    <div class="choice-row">
      <button class="room-choice" id="shop-remove" ${run.gold < 75 ? 'disabled' : ''}><span>✂️</span><b>Remove a card</b><span>🪙 75</span></button>
      <button class="room-choice" id="shop-leave"><span>🚪</span><b>Leave</b><span>Back to the road</span></button>
    </div></main>`);
  app.querySelectorAll('[data-buy]').forEach((el) => el.onclick = () => {
    const s = pending.stock[Number(el.dataset.buy)];
    if (s.sold || run.gold < s.price) return;
    run.gold -= s.price; s.sold = true; run.deck.push({ id: s.id, up: false }); sfx.play(); showShop();
  });
  document.getElementById('shop-leave').onclick = () => { pending = null; showMap(); };
  const removeBtn = document.getElementById('shop-remove');
  if (removeBtn) removeBtn.onclick = () => {
    show(`${topBarHtml(run)}<main class="center-screen"><h2>✂️ Remove which card?</h2>
      <div class="deck-grid">${run.deck.map((c, i) => cardHtml(c, { attrs: `data-remove="${i}"` })).join('')}</div></main>`);
    app.querySelectorAll('[data-remove]').forEach((el) => el.onclick = () => {
      run.gold -= 75; run.deck.splice(Number(el.dataset.remove), 1); showShop();
    });
  };
}

function showEvent() {
  screen = 'event';
  show(`${topBarHtml(run)}<main class="center-screen">
    <h2>❓ The Cracked Font</h2>
    <p class="event-text">A font of black water hums at the same pitch as the Bell.
    Something glints at the bottom. The water is very cold, and very awake.</p>
    <div class="choice-row">
      <button class="room-choice" id="ev-dive"><span>🤿</span><b>Dive for it</b><span>Lose 6 HP, gain a relic</span></button>
      <button class="room-choice" id="ev-drink"><span>🥤</span><b>Drink deep</b><span>Heal 10 HP, add Soot to your deck</span></button>
      <button class="room-choice" id="ev-leave"><span>🚶</span><b>Walk on</b><span>Nothing happens</span></button>
    </div></main>`);
  document.getElementById('ev-dive').onclick = () => {
    run.hp = Math.max(1, run.hp - 6);
    const pool = unownedRelics();
    if (pool.length) grantRelic(pool[Math.floor(run.rng() * pool.length)]);
    showMap();
  };
  document.getElementById('ev-drink').onclick = () => {
    run.hp = Math.min(run.maxHp, run.hp + 10);
    run.deck.push({ id: 'soot', up: false });
    showMap();
  };
  document.getElementById('ev-leave').onclick = showMap;
}

function showTreasure() {
  screen = 'treasure';
  const pool = unownedRelics().slice(0, 2);
  show(`${topBarHtml(run)}<main class="center-screen">
    <h2>🧰 A tollkeeper's cache</h2><p class="hint">Take one:</p>
    <div class="choice-row">
      ${pool.map((id) => `<button class="relic-choice" data-treasure="${id}">
        <span class="relic-glyph">${RELICS[id].glyph}</span><b>${RELICS[id].name}</b><span>${RELICS[id].text}</span></button>`).join('')}
      <button class="relic-choice" data-treasure="gold"><span class="relic-glyph">🪙</span><b>Gold</b><span>+60 gold</span></button>
    </div></main>`);
  app.querySelectorAll('[data-treasure]').forEach((el) => el.onclick = () => {
    if (el.dataset.treasure === 'gold') run.gold += 60; else grantRelic(el.dataset.treasure);
    sfx.win(); showMap();
  });
}

function showVictory() {
  screen = 'victory'; sfx.bell(); sfx.win();
  show(`${topBarHtml(run)}<main class="center-screen">
    <div class="title-bell">🔕</div><h2>The Bell is silent.</h2>
    <p class="event-text">You climbed the tower with a deck of ${run.deck.length} cards,
    won ${run.fightsWon} fights, played ${run.cardsPlayed} cards, and finished on ${run.hp} HP.
    Every run drafts differently — climb again and build another deck.</p>
    <button class="big-btn" id="again-btn">▶ New run</button></main>`);
  document.getElementById('again-btn').onclick = showTitle;
}

function showDefeat() {
  screen = 'defeat';
  show(`${topBarHtml(run)}<main class="center-screen">
    <div class="title-bell">💀</div><h2>The Bell tolls for you.</h2>
    <p class="event-text">You fell with a deck of ${run.deck.length} cards after ${run.fightsWon} won fights.
    The tower reshuffles: new road, new drafts, new intents to read.</p>
    <button class="big-btn" id="again-btn">▶ Try another run</button></main>`);
  document.getElementById('again-btn').onclick = showTitle;
}

// ---------- keyboard ----------
document.addEventListener('keydown', (ev) => {
  if (screen !== 'combat' || !combat || combat.result) return;
  if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); doEndTurn(); }
  const n = Number(ev.key);
  if (n >= 1 && n <= combat.hand.length) clickCard(n - 1);
  if (ev.key === 'Escape') { selected = null; showCombat(); }
});

// ---------- staged states for screenshots (?shot=combat|map|reward|boss) ----------
// Real game states built through the same code paths a player reaches.
function stagedRun() {
  run = newRun(20261212);
  run.deck.push(
    { id: 'ember-lash', up: false }, { id: 'bellfall', up: true }, { id: 'fervor', up: false },
    { id: 'crack-the-mould', up: false }, { id: 'iron-chime', up: true }, { id: 'cinder-fan', up: false },
  );
  run.relics = ['ember-heart', 'soot-lens'];
  run.maxHp = 76; run.hp = 54; run.gold = 132;
  return run;
}
function stageShot(kind) {
  stagedRun();
  if (kind === 'map') {
    const path = [run.map.nodes.find((n) => n.row === 0), null, null, null];
    run.at = path[0].id; run.visited = [path[0].id];
    for (let r = 1; r <= 3; r++) {
      const next = reachableNodes(run.map, run.at)[0];
      run.at = next; run.visited.push(next);
    }
    showMap();
  } else if (kind === 'reward') {
    run.at = run.map.nodes.find((n) => n.type === 'elite')?.id || run.map.nodes[0].id;
    combat = startCombat(run, ['furnace-brute']);
    combat.result = 'won';
    showReward();
  } else if (kind === 'boss') {
    combat = startCombat(run, ['hollow-bell']);
    combat.hand = [
      { id: 'bellfall', up: true }, { id: 'crack-the-mould', up: false },
      { id: 'grave-ward', up: false }, { id: 'ember-lash', up: false }, { id: 'stoke', up: false },
    ];
    combat.enemies[0].hp = 96; combat.enemies[0].burn = 5; combat.enemies[0].cracked = 2;
    combat.enemies[0].intent = { kind: 'attack', amount: 24, hits: 1, label: 'The Final Toll' };
    combat.block = 9; combat.strength = 2; combat.energy = 3; combat.turn = 6;
    run.hp = combat.playerHp = 41;
    message = 'The Final Toll is coming for 24. Block up, or burn it down first.';
    showCombat([{ who: combat.enemies[0], text: '-15', cls: 'floater-damage' }]);
  } else { // combat cover
    combat = startCombat(run, ['chain-ringer', 'wax-widow']);
    combat.hand = [
      { id: 'ember-lash', up: false }, { id: 'bellfall', up: true }, { id: 'ward', up: false },
      { id: 'crack-the-mould', up: false }, { id: 'double-toll', up: false },
    ];
    combat.enemies[0].hp = 31; combat.enemies[0].burn = 3;
    combat.enemies[0].intent = { kind: 'attack', amount: 7, hits: 2, label: 'Chain Swing' };
    combat.enemies[1].hp = 38; combat.enemies[1].block = 9; combat.enemies[1].cracked = 1;
    combat.enemies[1].intent = { kind: 'weaken', amount: 1, label: 'Dim the Wick' };
    combat.block = 5; combat.energy = 2; combat.turn = 3;
    message = 'Chain Ringer swings twice for 7 — Ward up, or Crack it and finish with Bellfall+?';
    showCombat([
      { who: combat.enemies[0], text: '-9', cls: 'floater-damage' },
      { who: 'player', text: '🛡️ +5', cls: 'floater-block' },
    ]);
  }
}

const shot = params.get('shot');
if (shot) stageShot(shot); else showTitle();
