// Original SVG creature art, drawn per enemy kind. Silhouette + glowing eyes
// reads at a glance even when the screenshot is shrunk to a contact sheet.
const BODIES = {
  imp: '<path d="M50 18 L34 4 L40 26 Q22 34 26 58 L14 88 L34 76 L38 96 L48 80 L58 96 L62 76 L82 88 L72 58 Q76 34 60 26 L66 4 Z"/>',
  hound: '<path d="M8 62 Q6 40 30 34 L52 18 L62 30 Q88 30 92 48 L84 54 L88 78 L74 78 L70 62 L40 62 L34 80 L20 80 L24 64 Z"/>',
  widow: '<path d="M50 8 Q78 8 76 40 L92 22 L96 30 L78 52 L94 66 L88 74 L70 60 Q66 92 50 96 Q34 92 30 60 L12 74 L6 66 L22 52 L4 30 L8 22 L24 40 Q22 8 50 8Z"/>',
  ringer: '<path d="M38 96 L42 52 Q30 44 34 28 Q38 12 50 12 Q62 12 66 28 Q70 44 58 52 L62 96 Z M66 30 Q88 20 90 44 Q82 58 68 50Z"/>',
  moth: '<path d="M50 30 Q14 2 6 34 Q4 62 42 58 L44 92 L56 92 L58 58 Q96 62 94 34 Q86 2 50 30Z"/>',
  acolyte: '<path d="M50 4 Q76 14 74 44 L82 96 L18 96 L26 44 Q24 14 50 4Z M50 20 Q64 28 62 46 Q50 56 38 46 Q36 28 50 20Z" fill-rule="evenodd"/>',
  brute: '<path d="M22 96 L26 44 Q10 40 14 22 Q20 6 38 10 Q50 2 62 10 Q80 6 86 22 Q90 40 74 44 L78 96 Z"/>',
  wraith: '<path d="M50 6 Q80 10 78 44 L84 96 L66 82 L54 96 L44 80 L32 96 L18 84 L24 44 Q22 10 50 6Z"/>',
  bell: '<path d="M50 4 a7 7 0 1 1 0.1 0 M50 14 Q78 22 76 58 L86 80 L14 80 L24 58 Q22 22 50 14Z M38 88 a12 9 0 0 0 24 0Z"/>',
};

export function enemyArt(art, hue, size = 190) {
  const body = BODIES[art] || BODIES.imp;
  return `<svg class="creature" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true">
    <defs><radialGradient id="g-${art}" cx="50%" cy="32%">
      <stop offset="0%" stop-color="hsl(${hue} 70% 52%)"/>
      <stop offset="70%" stop-color="hsl(${hue} 65% 30%)"/>
      <stop offset="100%" stop-color="hsl(${hue} 70% 16%)"/>
    </radialGradient></defs>
    <ellipse cx="50" cy="94" rx="34" ry="5" fill="rgba(0,0,0,.45)"/>
    <g fill="url(#g-${art})" stroke="hsl(${hue} 80% 72%)" stroke-width="1.6">${body}</g>
    <circle cx="42" cy="42" r="3.4" fill="#ffe9a8"/><circle cx="58" cy="42" r="3.4" fill="#ffe9a8"/>
    <circle cx="42" cy="42" r="1.4" fill="#1a0f05"/><circle cx="58" cy="42" r="1.4" fill="#1a0f05"/>
  </svg>`;
}

// What the enemy will do next, big enough to plan around before it lands.
export function intentBadge(intent, strength = 0) {
  if (!intent) return '';
  const map = {
    attack: ['⚔️', `${intent.amount + strength}${intent.hits > 1 ? `×${intent.hits}` : ''}`, 'attack'],
    block: ['🛡️', `${intent.amount}`, 'block'],
    buff: ['⬆️', `+${intent.amount} Fervor`, 'buff'],
    weaken: ['💧', `Weak ${intent.amount}`, 'debuff'],
    soot: ['🌑', `Soot ×${intent.amount}`, 'debuff'],
  };
  const [icon, amount, cls] = map[intent.kind] || ['❔', '', ''];
  return `<div class="intent intent-${cls}" title="${intent.label}"><span class="intent-icon">${icon}</span><span class="intent-amount">${amount}</span><span class="intent-label">${intent.label}</span></div>`;
}

export function statusChips(entity) {
  const chips = [];
  if (entity.block > 0) chips.push(`<span class="chip chip-block">🛡️ ${entity.block}</span>`);
  if (entity.burn > 0) chips.push(`<span class="chip chip-burn">🔥 Burn ${entity.burn}</span>`);
  if (entity.weak > 0) chips.push(`<span class="chip chip-weak">💧 Weak ${entity.weak}</span>`);
  if (entity.cracked > 0) chips.push(`<span class="chip chip-cracked">💥 Cracked ${entity.cracked}</span>`);
  if (entity.strength > 0) chips.push(`<span class="chip chip-strength">💪 Fervor ${entity.strength}</span>`);
  return chips.join('');
}
