// DOM rendering: cards, enemies, the map road, and every screen's markup.
// main.js owns state and input; this file only turns state into HTML.
import { cardView } from './cards.js';
import { NODE_KINDS } from './map.js';
import { RELICS } from './enemies.js';
import { enemyArt, intentBadge, statusChips } from './art.js';

export function cardHtml(card, opts = {}) {
  const v = cardView(card);
  const cls = ['card', `rarity-${v.rarity}`, `type-${v.type}`];
  if (opts.playable) cls.push('playable');
  if (opts.selected) cls.push('selected');
  if (opts.dim) cls.push('dim');
  const cost = v.cost < 0 ? '—' : v.cost;
  return `<button class="${cls.join(' ')}" data-hand="${opts.index ?? ''}" data-card="${v.id}"
    style="--hue:${v.hue}" ${opts.attrs || ''}>
    <span class="card-cost">${cost}</span>
    <span class="card-name">${v.name}</span>
    <span class="card-art">${v.glyph}</span>
    <span class="card-type">${v.type}</span>
    <span class="card-text">${v.text}</span>
  </button>`;
}

export function enemyHtml(enemy, index, targetable) {
  const pct = Math.max(0, Math.round((enemy.hp / enemy.maxHp) * 100));
  return `<div class="enemy ${enemy.hp <= 0 ? 'dead' : ''} ${targetable ? 'targetable' : ''}" data-enemy="${index}">
    ${intentBadge(enemy.intent, enemy.strength)}
    ${enemyArt(enemy.art, enemy.hue, enemy.boss ? 240 : 185)}
    <div class="enemy-name">${enemy.name}${enemy.elite ? ' · ELITE' : ''}${enemy.boss ? ' · BOSS' : ''}</div>
    <div class="hpbar"><div class="hpfill" style="width:${pct}%"></div>
      <span class="hptext">❤️ ${enemy.hp} / ${enemy.maxHp}</span></div>
    <div class="chips">${statusChips(enemy)}</div>
  </div>`;
}

export function topBarHtml(run, extra = '') {
  const relics = run.relics.map((id) =>
    `<span class="relic" title="${RELICS[id].name}: ${RELICS[id].text}">${RELICS[id].glyph}</span>`).join('');
  return `<header class="topbar">
    <span class="brand">🔔 Toll of the Hollow Bell</span>
    <span class="stat hp-stat">❤️ ${run.hp} / ${run.maxHp}</span>
    <span class="stat">🪙 ${run.gold}</span>
    <span class="stat">🃏 Deck ${run.deck.length}</span>
    <span class="relics">${relics}</span>
    <span class="topbar-extra">${extra}</span>
    <button class="ghost-btn" id="deck-btn">View deck</button>
  </header>`;
}

export function mapHtml(run, reachable) {
  const W = 880, H = 560;
  const pos = (n) => ({
    x: ((n.col + 0.5) / n.cols) * W,
    y: H - 44 - (n.row / (run.map.rows - 1)) * (H - 92),
  });
  const byId = new Map(run.map.nodes.map((n) => [n.id, n]));
  let roads = '';
  for (const n of run.map.nodes) {
    for (const nextId of n.next) {
      const a = pos(n), b = pos(byId.get(nextId));
      const taken = run.visited.includes(n.id) && run.visited.includes(nextId);
      roads += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="road ${taken ? 'road-taken' : ''}"/>`;
    }
  }
  let nodes = '';
  for (const n of run.map.nodes) {
    const p = pos(n);
    const kind = NODE_KINDS[n.type];
    const state = run.at === n.id ? 'here' : reachable.includes(n.id) ? 'reachable'
      : run.visited.includes(n.id) ? 'visited' : 'locked';
    nodes += `<g class="map-node node-${n.type} ${state}" data-node="${n.id}" transform="translate(${p.x},${p.y})">
      <circle r="${n.type === 'boss' ? 30 : 21}"/>
      <text class="map-glyph" y="7">${kind.glyph}</text>
      <text class="map-label" y="${n.type === 'boss' ? 46 : 35}">${kind.label}</text>
    </g>`;
  }
  return `<div class="map-wrap"><h2>🗺️ The road up the bell tower</h2>
    <p class="hint">Pick a glowing room. Every road ends at the Hollow Bell — plan your rests, shops and elites.</p>
    <svg class="map" viewBox="0 0 ${W} ${H}">${roads}${nodes}</svg></div>`;
}

export function deckOverlayHtml(run) {
  const sorted = run.deck.slice().sort((a, b) => a.id.localeCompare(b.id));
  return `<div class="overlay" id="deck-overlay"><div class="panel panel-wide">
    <h2>🃏 Your deck (${run.deck.length} cards)</h2>
    <div class="deck-grid">${sorted.map((c) => cardHtml(c)).join('')}</div>
    <button class="big-btn" id="deck-close">Close</button></div></div>`;
}
