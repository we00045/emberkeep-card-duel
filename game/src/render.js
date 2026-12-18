// Emberkeep — the canvas renderer: table, cards, HUD, screens and animation.
// One job: paint the app state. It never changes game rules; it only draws.
// Layout is computed here and exposed through getLayout(), so the main loop can
// hit-test buttons and cards against exactly what was painted.
import { PHASE_BUFF, PHASES, SUITS, VIEW } from './config.js';
import { CARD_BY_ID, effectiveCost } from './cards.js';
import { DIFFICULTIES, RIVALS } from './rivals.js';
import { phaseName } from './engine.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_SELECT = 'select';
export const SCREEN_DUEL = 'duel';
export const SCREEN_WIN = 'win';
export const SCREEN_LOSS = 'loss';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_HELP = 'help';

const TITLE_FONT = 'Georgia, "Times New Roman", serif';
const BODY_FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Draw a suit icon (flame / wave / thorn / star) centred at (x, y), size s, in colour. */
export function drawSuitIcon(ctx, icon, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, s * 0.08);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (icon === 'flame') {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.55);
    ctx.bezierCurveTo(s * 0.42, -s * 0.2, s * 0.38, s * 0.22, s * 0.16, s * 0.42);
    ctx.bezierCurveTo(s * 0.3, s * 0.28, s * 0.05, s * 0.3, 0, s * 0.12);
    ctx.bezierCurveTo(-s * 0.08, s * 0.3, -s * 0.32, s * 0.26, -s * 0.18, s * 0.42);
    ctx.bezierCurveTo(-s * 0.42, s * 0.18, -s * 0.34, -s * 0.22, 0, -s * 0.55);
    ctx.fill();
  } else if (icon === 'wave') {
    for (let row = -1; row <= 1; row += 1) {
      ctx.beginPath();
      const yy = row * s * 0.28;
      ctx.moveTo(-s * 0.5, yy);
      ctx.bezierCurveTo(-s * 0.25, yy - s * 0.26, s * 0.25, yy + s * 0.26, s * 0.5, yy);
      ctx.stroke();
    }
  } else if (icon === 'thorn') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.45, s * 0.5);
    ctx.bezierCurveTo(-s * 0.2, s * 0.1, s * 0.2, -s * 0.1, s * 0.45, -s * 0.5);
    ctx.stroke();
    for (const [px, py, ang] of [[-0.28, 0.28, -0.9], [0.05, 0.02, 0.9], [0.3, -0.28, -0.9]]) {
      ctx.beginPath();
      ctx.moveTo(px * s, py * s);
      ctx.lineTo((px + Math.cos(ang) * 0.22) * s, (py + Math.sin(ang) * 0.22) * s);
      ctx.stroke();
    }
  } else {
    // star: 5-point polygon
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? s * 0.55 : s * 0.24;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawHpBar(ctx, x, y, w, h, hp, maxHp, shield, color) {
  ctx.save();
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fill();
  const frac = Math.max(0, hp / maxHp);
  if (frac > 0) {
    rr(ctx, x + 2, y + 2, (w - 4) * frac, h - 4, (h - 4) / 2);
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, color);
    grad.addColorStop(1, '#ffffff');
    ctx.fillStyle = grad;
    ctx.fill();
  }
  if (shield > 0) {
    ctx.fillStyle = '#7fc4ff';
    ctx.font = `bold ${h - 4}px ${BODY_FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`🛡 ${shield}`, x + w + 10, y + h / 2);
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${h - 2}px ${BODY_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 4;
  ctx.fillText(`${hp} / ${maxHp}`, x + w / 2, y + h / 2 + 1);
  ctx.restore();
}

function drawEnergyOrbs(ctx, x, y, energy, maxEnergy) {
  for (let i = 0; i < maxEnergy; i += 1) {
    const cx = x + i * 30;
    ctx.beginPath();
    ctx.arc(cx, y, 11, 0, Math.PI * 2);
    if (i < energy) {
      const g = ctx.createRadialGradient(cx - 3, y - 3, 2, cx, y, 11);
      g.addColorStop(0, '#fff3b0');
      g.addColorStop(0.5, '#ffd94d');
      g.addColorStop(1, '#b8860b');
      ctx.fillStyle = g;
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
    }
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function drawCardFace(ctx, card, x, y, w, h, opts = {}) {
  const suit = SUITS[card.suit];
  const dim = opts.dim ?? false;
  const selected = opts.selected ?? false;
  ctx.save();
  if (dim) ctx.globalAlpha = 0.55;
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = '#f4ead6';
  ctx.fill();
  ctx.lineWidth = selected ? 5 : 3;
  ctx.strokeStyle = selected ? '#ffd94d' : suit.color;
  ctx.stroke();
  // suit band
  rr(ctx, x + 3, y + 3, w - 6, h * 0.24, 9);
  ctx.fillStyle = suit.color;
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${Math.round(w * 0.11)}px ${BODY_FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(suit.name.toUpperCase(), x + 10, y + h * 0.13);
  // cost gem
  const gemR = w * 0.14;
  const gx = x + gemR + 4;
  const gy = y + h * 0.36;
  ctx.beginPath();
  ctx.arc(gx, gy, gemR, 0, Math.PI * 2);
  const gg = ctx.createRadialGradient(gx - 3, gy - 3, 2, gx, gy, gemR);
  gg.addColorStop(0, '#fff3b0');
  gg.addColorStop(0.6, '#e8a91c');
  gg.addColorStop(1, '#8f6400');
  ctx.fillStyle = gg;
  ctx.fill();
  ctx.strokeStyle = '#5c3d00';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#3a2700';
  ctx.font = `bold ${Math.round(gemR * 1.15)}px ${BODY_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(String(opts.cost ?? card.cost), gx, gy + 1);
  if (opts.cost !== undefined && opts.cost < card.cost) {
    ctx.fillStyle = '#2f9dff';
    ctx.font = `bold 11px ${BODY_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('TIDE', gx, gy + gemR + 10);
  }
  // suit icon, large
  drawSuitIcon(ctx, suit.icon, x + w * 0.68, y + h * 0.38, w * 0.34, suit.dark);
  // power number + effect label
  const powerLabel = {
    strike: 'DMG', drain: 'DMG', shield: 'SHIELD', heal: 'HEAL', draw: 'DRAW',
    thorn: 'THORN', energy: 'ENERGY', weaken: 'WEAKEN', cleanse: 'CLEANSE', empower: 'POWER',
  }[card.effect] ?? '';
  ctx.fillStyle = '#1c2433';
  ctx.font = `bold ${Math.round(w * 0.2)}px ${BODY_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(String(card.power), x + 12, y + h * 0.52);
  ctx.font = `bold ${Math.round(w * 0.07)}px ${BODY_FONT}`;
  ctx.fillStyle = suit.dark;
  ctx.fillText(powerLabel, x + 12, y + h * 0.6);
  // name
  ctx.fillStyle = '#1c2433';
  ctx.font = `bold ${Math.round(w * 0.105)}px ${TITLE_FONT}`;
  ctx.fillText(card.name, x + 12, y + h * 0.68);
  // effect text
  ctx.font = `${Math.round(w * 0.082)}px ${BODY_FONT}`;
  ctx.fillStyle = '#3c465c';
  const lines = wrapText(ctx, card.text, w - 24);
  lines.slice(0, 2).forEach((line, i) => ctx.fillText(line, x + 12, y + h * 0.76 + i * Math.round(w * 0.095)));
  // flavor
  ctx.font = `italic ${Math.round(w * 0.068)}px ${TITLE_FONT}`;
  ctx.fillStyle = '#7a6a55';
  const flines = wrapText(ctx, card.flavor, w - 24);
  if (flines[0]) ctx.fillText(flines[0], x + 12, y + h - 12);
  ctx.restore();
}

function drawCardBack(ctx, x, y, w, h) {
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = '#16233a';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#2f9dff';
  ctx.stroke();
  rr(ctx, x + 6, y + 6, w - 12, h - 12, 7);
  ctx.strokeStyle = 'rgba(47,157,255,0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  drawSuitIcon(ctx, 'wave', x + w / 2, y + h / 2, w * 0.4, '#2f9dff');
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const floaters = [];
  const particles = [];
  let shake = 0;
  let phaseSweep = 0;
  let time = 0;

  function addFloater(x, y, text, color, big) {
    floaters.push({ x, y, text, color, t: 0, big: !!big });
  }
  function addShake(amount) {
    shake = Math.max(shake, amount);
  }
  function addPhaseSweep() {
    phaseSweep = 1;
  }
  function burstEmbers(x, y, n) {
    for (let i = 0; i < (n ?? 60); i += 1) {
      const a = Math.random() * Math.PI * 2;
      const sp = 60 + Math.random() * 260;
      particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 120,
        t: 0, life: 0.9 + Math.random() * 0.9,
        color: ['#ff5a2a', '#ffd94d', '#ffb08a'][i % 3], r: 2 + Math.random() * 4,
      });
    }
  }

  function drawBackground(app) {
    const phase = app.game ? PHASES[app.game.phaseIndex] : 'ember';
    const tint = PHASE_BUFF[phase].tint;
    const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    g.addColorStop(0, '#0a1424');
    g.addColorStop(0.55, '#0e2a3a');
    g.addColorStop(1, '#0a1a2c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // phase glow
    const rg = ctx.createRadialGradient(640, 330, 40, 640, 330, 520);
    rg.addColorStop(0, tint + '2e');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // stars
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 70; i += 1) {
      const sx = (i * 173 + 41) % VIEW.width;
      const sy = (i * 97 + 13) % 300;
      ctx.globalAlpha = 0.25 + ((i * 7) % 10) / 18;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
    // lighthouse silhouette, left
    ctx.fillStyle = 'rgba(4,10,20,0.85)';
    ctx.fillRect(58, 180, 34, 620);
    ctx.beginPath();
    ctx.moveTo(48, 180);
    ctx.lineTo(102, 180);
    ctx.lineTo(92, 140);
    ctx.lineTo(58, 140);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(75, 128, 16, 0, Math.PI * 2);
    ctx.fill();
    // light beam
    ctx.save();
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.moveTo(75, 128);
    ctx.lineTo(430, 60);
    ctx.lineTo(430, 210);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // sea at the bottom
    ctx.strokeStyle = 'rgba(47,157,255,0.35)';
    ctx.lineWidth = 2;
    for (let row = 0; row < 3; row += 1) {
      ctx.beginPath();
      for (let x = 0; x <= VIEW.width; x += 16) {
        const y = 786 - row * 8 + Math.sin((x + time * 40 + row * 50) / 60) * 3;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // phase sweep
    if (phaseSweep > 0) {
      ctx.save();
      ctx.globalAlpha = phaseSweep * 0.35;
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx.restore();
      phaseSweep = Math.max(0, phaseSweep - 0.02);
    }
  }

  function drawTideDial(app) {
    const game = app.game;
    const cx = 640;
    const cy = 300;
    const r = 66;
    ctx.save();
    ctx.fillStyle = 'rgba(4,10,20,0.6)';
    ctx.beginPath();
    ctx.arc(cx, cy, r + 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();
    for (let i = 0; i < 4; i += 1) {
      const a0 = -Math.PI / 2 + (i * Math.PI) / 2;
      const a1 = a0 + Math.PI / 2;
      const active = i === game.phaseIndex;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, a0, a1);
      ctx.closePath();
      ctx.fillStyle = active ? SUITS[PHASES[i]].color : 'rgba(255,255,255,0.07)';
      ctx.fill();
      const ma = a0 + Math.PI / 4;
      drawSuitIcon(ctx, SUITS[PHASES[i]].icon, cx + Math.cos(ma) * r * 0.62, cy + Math.sin(ma) * r * 0.62, 26, active ? '#ffffff' : 'rgba(255,255,255,0.45)');
    }
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, Math.PI * 2);
    ctx.fillStyle = '#0a1424';
    ctx.fill();
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffd94d';
    ctx.font = `bold 15px ${BODY_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`R${game.round}`, cx, cy);
    ctx.fillStyle = '#eef4ff';
    ctx.font = `bold 20px ${TITLE_FONT}`;
    ctx.fillText(PHASE_BUFF[PHASES[game.phaseIndex]].label, cx, cy + r + 36);
    ctx.fillStyle = '#9fb4cc';
    ctx.font = `15px ${BODY_FONT}`;
    ctx.fillText(PHASE_BUFF[PHASES[game.phaseIndex]].text, cx, cy + r + 58);
    ctx.restore();
  }

  function drawButton(x, y, w, h, label, opts = {}) {
    const hover = opts.hover ?? false;
    const disabled = opts.disabled ?? false;
    ctx.save();
    if (disabled) ctx.globalAlpha = 0.45;
    rr(ctx, x, y, w, h, 10);
    const g = ctx.createLinearGradient(x, y, x, y + h);
    if (opts.primary) {
      g.addColorStop(0, hover ? '#ffe27a' : '#ffd94d');
      g.addColorStop(1, '#e8a91c');
    } else {
      g.addColorStop(0, hover ? '#2a4a66' : '#1d3247');
      g.addColorStop(1, '#12222f');
    }
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = opts.primary ? '#8f6400' : 'rgba(255,255,255,0.3)';
    ctx.stroke();
    ctx.fillStyle = opts.primary ? '#3a2700' : '#eef4ff';
    ctx.font = `bold ${opts.small ? 16 : 20}px ${BODY_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2 + 1);
    ctx.restore();
    return { x, y, w, h };
  }

  function handCardRect(index, count, hoverIndex, selectedIndex) {
    const w = 148;
    const h = 208;
    const gap = Math.min(158, (VIEW.width - 320) / Math.max(1, count));
    const total = gap * (count - 1) + w;
    const x0 = (VIEW.width - total) / 2;
    const lift = index === selectedIndex ? 34 : index === hoverIndex ? 22 : 0;
    return { x: x0 + index * gap, y: 566 - lift, w, h, lift };
  }

  function drawHand(app) {
    const game = app.game;
    const hand = game.player.hand;
    const phase = phaseName(game);
    hand.forEach((id, i) => {
      const card = CARD_BY_ID.get(id);
      const rect = handCardRect(i, hand.length, app.ui.hoverCard, app.ui.selected);
      const cost = effectiveCost(card, phase);
      drawCardFace(ctx, card, rect.x, rect.y, rect.w, rect.h, {
        cost,
        dim: cost > game.player.energy || game.turn !== 'player',
        selected: i === app.ui.selected,
      });
      if (i === app.ui.hoverCard && game.turn === 'player') {
        ctx.save();
        ctx.strokeStyle = 'rgba(255,217,77,0.9)';
        ctx.lineWidth = 2;
        rr(ctx, rect.x - 3, rect.y - 3, rect.w + 6, rect.h + 6, 14);
        ctx.stroke();
        ctx.restore();
      }
    });
    // resonance pips, under the tide dial
    const suits = ['ember', 'tide', 'thorn', 'star'];
    suits.forEach((suit, i) => {
      const count = game.resonance[suit];
      const x = 640 - 90 + i * 60;
      const y = 456;
      ctx.save();
      ctx.globalAlpha = count > 0 ? 1 : 0.3;
      drawSuitIcon(ctx, SUITS[suit].icon, x, y, 18, SUITS[suit].color);
      if (count > 0) {
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold 13px ${BODY_FONT}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`×${count}`, x + 13, y);
      }
      ctx.restore();
    });
  }

  function drawLog(app) {
    const game = app.game;
    ctx.save();
    ctx.fillStyle = 'rgba(4,10,20,0.55)';
    rr(ctx, 28, 420, 300, 132, 10);
    ctx.fill();
    ctx.fillStyle = '#9fb4cc';
    ctx.font = `bold 12px ${BODY_FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('THE KEEPER’S LOG', 42, 432);
    ctx.font = `13px ${BODY_FONT}`;
    game.log.slice(-5).forEach((entry, i) => {
      ctx.fillStyle = entry.kind === 'win' ? '#ffd94d' : entry.kind === 'lose' ? '#ff7a7a' : entry.kind === 'triad' ? '#ffd94d' : entry.kind === 'resonance' ? '#9fd4ff' : '#d7e3f2';
      const lines = wrapText(ctx, entry.text, 272);
      ctx.fillText(lines[0] ?? '', 42, 452 + i * 19);
    });
    ctx.restore();
  }

  function drawDuel(app) {
    const game = app.game;
    const ui = app.ui;
    // enemy portrait + name
    ctx.save();
    ctx.beginPath();
    ctx.arc(76, 62, 34, 0, Math.PI * 2);
    ctx.fillStyle = game.rival.color;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 30px ${TITLE_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(game.rival.name[0], 76, 64);
    ctx.fillStyle = '#eef4ff';
    ctx.font = `bold 21px ${TITLE_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(game.rival.name, 122, 46);
    ctx.fillStyle = '#9fb4cc';
    ctx.font = `14px ${BODY_FONT}`;
    ctx.fillText(`${game.rival.title} · ${game.rival.chapter}`, 122, 72);
    ctx.restore();
    // enemy HP bar
    drawHpBar(ctx, 320, 44, 420, 26, game.enemy.hp, game.enemy.maxHp, game.enemy.shield, '#ff5a7a');
    if (game.enemy.thorns > 0) {
      ctx.save();
      ctx.fillStyle = '#7ddc6a';
      ctx.font = `bold 15px ${BODY_FONT}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`🌿 ${game.enemy.thorns} thorns`, 752, 57);
      ctx.restore();
    }
    // intent bubble
    const intent = app.intent;
    if (intent && game.turn === 'player' && !game.over) {
      ctx.save();
      rr(ctx, 820, 30, 432, 54, 12);
      ctx.fillStyle = 'rgba(4,10,20,0.65)';
      ctx.fill();
      ctx.strokeStyle = intent.kind === 'strike' ? '#ff5a2a' : intent.kind === 'thorns' ? '#5ec94a' : '#7fc4ff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#ffd94d';
      ctx.font = `bold 13px ${BODY_FONT}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(intent.kind === 'strike' ? '⚔ INTENT' : intent.kind === 'thorns' ? '🌿 INTENT' : '🛡 INTENT', 836, 40);
      ctx.fillStyle = '#eef4ff';
      ctx.font = `14px ${BODY_FONT}`;
      const lines = wrapText(ctx, intent.text, 400);
      ctx.fillText(lines[0] ?? '', 836, 60);
      ctx.restore();
    }
    // score / combo / round, top right
    ctx.save();
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#9fb4cc';
    ctx.font = `bold 13px ${BODY_FONT}`;
    ctx.fillText('SCORE', 1252, 100);
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 26px ${BODY_FONT}`;
    ctx.fillText(String(game.score), 1252, 118);
    if (game.comboMult > 1) {
      ctx.fillStyle = '#ffd94d';
      ctx.font = `bold 16px ${BODY_FONT}`;
      ctx.fillText(`COMBO ×${game.comboMult}`, 1252, 150);
    }
    ctx.restore();
    // enemy hand (face down)
    const enemyHand = game.enemy.hand.length;
    const bw = 74;
    const bh = 104;
    const bgap = Math.min(84, (560 - bw) / Math.max(1, enemyHand));
    const bx0 = 640 - (bgap * (enemyHand - 1) + bw) / 2;
    for (let i = 0; i < enemyHand; i += 1) {
      drawCardBack(ctx, bx0 + i * bgap, 108, bw, bh);
    }
    ctx.save();
    ctx.fillStyle = '#9fb4cc';
    ctx.font = `13px ${BODY_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`${enemyHand} cards in hand`, 640, 222);
    ctx.restore();
    // tide dial
    drawTideDial(app);
    // played card (last played, centre-left of the dial)
    if (app.ui.playedCard) {
      const pc = app.ui.playedCard;
      const a = Math.max(0, 1 - pc.t / 1.6);
      ctx.save();
      ctx.globalAlpha = a;
      drawCardFace(ctx, pc.card, 250, 210, 150, 210, { cost: pc.cost });
      ctx.restore();
    }
    // log
    drawLog(app);
    // player area: HP, thorns, energy, piles
    drawHpBar(ctx, 320, 496, 420, 26, game.player.hp, game.player.maxHp, game.player.shield, '#5ec94a');
    if (game.player.thorns > 0) {
      ctx.save();
      ctx.fillStyle = '#7ddc6a';
      ctx.font = `bold 15px ${BODY_FONT}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`🌿 ${game.player.thorns} thorns`, 320, 540);
      ctx.restore();
    }
    ctx.save();
    ctx.fillStyle = '#9fb4cc';
    ctx.font = `bold 13px ${BODY_FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('ENERGY', 480, 540);
    ctx.restore();
    drawEnergyOrbs(ctx, 560, 540, game.player.energy, game.player.maxEnergy);
    ctx.save();
    ctx.fillStyle = '#9fb4cc';
    ctx.font = `13px ${BODY_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`Deck ${game.player.pile.draw.length}`, 92, 600);
    ctx.fillText(`Discard ${game.player.pile.discard.length}`, 92, 622);
    ctx.restore();
    drawCardBack(ctx, 56, 636, 74, 104);
    // hand
    drawHand(app);
    // end turn button
    const endRect = drawButton(1120, 560, 132, 52, game.turn === 'player' ? 'END TURN ⏎' : 'RIVAL…', {
      primary: game.turn === 'player',
      disabled: game.turn !== 'player',
      hover: ui.hoverButton === 'end',
      small: true,
    });
    ui.rects.endTurn = endRect;
    // help / mute hints
    ctx.save();
    ctx.fillStyle = 'rgba(159,180,204,0.75)';
    ctx.font = `12px ${BODY_FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText('1–8 select · Enter play · Space end turn · H help · M mute · P pause', 1252, 790);
    ctx.restore();
    // turn banner
    if (game.turn === 'enemy' && !game.over) {
      ctx.save();
      ctx.fillStyle = 'rgba(255,217,77,0.95)';
      ctx.font = `bold 18px ${TITLE_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(`${game.rival.name} is playing…`, 640, 470);
      ctx.restore();
    }
  }

  function drawTitle(app) {
    const ui = app.ui;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94d';
    ctx.font = `bold 84px ${TITLE_FONT}`;
    ctx.shadowColor = 'rgba(255,122,60,0.5)';
    ctx.shadowBlur = 30;
    ctx.fillText('EMBERKEEP', 640, 210);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#eef4ff';
    ctx.font = `italic 30px ${TITLE_FONT}`;
    ctx.fillText('Duel of the Rising Tide', 640, 262);
    ctx.fillStyle = '#9fd4ff';
    ctx.font = `17px ${BODY_FONT}`;
    ctx.fillText('The last lighthouse. Three rivals. One tide that never stops.', 640, 306);
    // stats line — the numbers, up front
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 22px ${BODY_FONT}`;
    ctx.fillText('72 CARDS  ·  3 RIVALS  ·  3 DIFFICULTIES  ·  4-PHASE TIDE', 640, 360);
    ctx.fillStyle = '#9fb4cc';
    ctx.font = `15px ${BODY_FONT}`;
    ctx.fillText('Play two of a suit to spark Resonance. Three of a suit calls a Triad.', 640, 392);
    ctx.fillText('Read the rival’s intent. Answer the tide, or drown in it.', 640, 416);
    ctx.restore();
    ui.rects.start = drawButton(520, 460, 240, 58, '⚔  START DUEL', { primary: true, hover: ui.hoverButton === 'start' });
    ui.rects.howto = drawButton(520, 534, 240, 52, 'HOW TO PLAY', { hover: ui.hoverButton === 'howto' });
    if (app.best > 0) {
      ctx.save();
      ctx.fillStyle = '#ffd94d';
      ctx.font = `bold 16px ${BODY_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(`Best score: ${app.best}`, 640, 630);
      ctx.restore();
    }
    ctx.save();
    ctx.fillStyle = 'rgba(159,180,204,0.8)';
    ctx.font = `13px ${BODY_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('An original card duel — 72 hand-written cards, no borrowed decks.', 640, 770);
    ctx.restore();
  }

  function drawSelect(app) {
    const ui = app.ui;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#eef4ff';
    ctx.font = `bold 40px ${TITLE_FONT}`;
    ctx.fillText('Choose your rival', 640, 96);
    ctx.fillStyle = '#9fb4cc';
    ctx.font = `16px ${BODY_FONT}`;
    ctx.fillText('Each rival keeps a different deck — and a different temper.', 640, 128);
    ctx.restore();
    ui.rects.rivals = [];
    RIVALS.forEach((rival, i) => {
      const x = 190 + i * 320;
      const y = 170;
      const w = 280;
      const h = 330;
      const selected = app.ui.selectedRival === rival.id;
      ctx.save();
      rr(ctx, x, y, w, h, 14);
      ctx.fillStyle = selected ? '#1d3247' : 'rgba(10,20,36,0.85)';
      ctx.fill();
      ctx.lineWidth = selected ? 4 : 2;
      ctx.strokeStyle = selected ? '#ffd94d' : rival.color;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + w / 2, y + 76, 44, 0, Math.PI * 2);
      ctx.fillStyle = rival.color;
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold 40px ${TITLE_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(rival.name[0], x + w / 2, y + 78);
      ctx.fillStyle = '#eef4ff';
      ctx.font = `bold 24px ${TITLE_FONT}`;
      ctx.fillText(rival.name, x + w / 2, y + 152);
      ctx.fillStyle = rival.accent;
      ctx.font = `italic 16px ${TITLE_FONT}`;
      ctx.fillText(rival.title, x + w / 2, y + 180);
      ctx.fillStyle = '#9fb4cc';
      ctx.font = `15px ${BODY_FONT}`;
      ctx.fillText(`${rival.chapter}  ·  ${rival.hp} HP`, x + w / 2, y + 212);
      const lines = wrapText(ctx, `“${rival.taunt}”`, w - 36);
      ctx.font = `italic 14px ${TITLE_FONT}`;
      ctx.fillStyle = '#d7e3f2';
      lines.slice(0, 3).forEach((line, li) => ctx.fillText(line, x + w / 2, y + 244 + li * 20));
      const stars = app.progress[rival.id] ?? 0;
      if (stars > 0) {
        ctx.fillStyle = '#ffd94d';
        ctx.font = `bold 18px ${BODY_FONT}`;
        ctx.fillText('★'.repeat(stars) + '☆'.repeat(3 - stars), x + w / 2, y + 306);
      }
      ctx.restore();
      ui.rects.rivals.push({ x, y, w, h, id: rival.id });
    });
    ctx.save();
    ctx.fillStyle = '#eef4ff';
    ctx.font = `bold 22px ${TITLE_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('Difficulty', 640, 556);
    ctx.restore();
    ui.rects.difficulties = [];
    DIFFICULTIES.forEach((d, i) => {
      const x = 340 + i * 220;
      const selected = app.ui.selectedDifficulty === d.id;
      const rect = drawButton(x, 580, 190, 56, d.name, { primary: selected, hover: ui.hoverButton === `diff-${d.id}` });
      ui.rects.difficulties.push({ ...rect, id: d.id });
      ctx.save();
      ctx.fillStyle = '#9fb4cc';
      ctx.font = `13px ${BODY_FONT}`;
      ctx.textAlign = 'center';
      const blurbLines = wrapText(ctx, d.blurb, 190);
      blurbLines.slice(0, 2).forEach((line, li) => ctx.fillText(line, x + 95, 658 + li * 17));
      ctx.restore();
    });
    ui.rects.begin = drawButton(520, 690, 240, 56, 'BEGIN THE DUEL', { primary: true, hover: ui.hoverButton === 'begin' });
    ui.rects.back = drawButton(40, 30, 110, 40, '← BACK', { hover: ui.hoverButton === 'back', small: true });
  }

  function drawWin(app) {
    const game = app.game;
    const ui = app.ui;
    ctx.save();
    rr(ctx, 340, 130, 600, 500, 16);
    ctx.fillStyle = 'rgba(10,20,36,0.94)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffd94d';
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94d';
    ctx.font = `bold 56px ${TITLE_FONT}`;
    ctx.shadowColor = 'rgba(255,217,77,0.6)';
    ctx.shadowBlur = 22;
    ctx.fillText('THE LIGHT HOLDS', 640, 230);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#eef4ff';
    ctx.font = `italic 22px ${TITLE_FONT}`;
    ctx.fillText(`${game.rival.name} is beaten — the tide retreats, for now.`, 640, 278);
    ctx.fillStyle = '#ffd94d';
    ctx.font = `48px ${BODY_FONT}`;
    ctx.fillText('★'.repeat(game.over.stars) + '☆'.repeat(3 - game.over.stars), 640, 356);
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 30px ${BODY_FONT}`;
    ctx.fillText(`Score ${game.score}`, 640, 414);
    ctx.fillStyle = '#9fb4cc';
    ctx.font = `16px ${BODY_FONT}`;
    ctx.fillText(`Finished with ${game.player.hp} HP in ${game.round} rounds`, 640, 448);
    ctx.restore();
    const nextIndex = RIVALS.findIndex((r) => r.id === game.rival.id) + 1;
    if (nextIndex < RIVALS.length) {
      ui.rects.next = drawButton(430, 486, 420, 54, `NEXT: ${RIVALS[nextIndex].name} →`, { primary: true, hover: ui.hoverButton === 'next' });
      ui.rects.rematch = drawButton(430, 552, 200, 48, 'REMATCH', { hover: ui.hoverButton === 'rematch' });
      ui.rects.title = drawButton(650, 552, 200, 48, 'TITLE', { hover: ui.hoverButton === 'title' });
    } else {
      ctx.save();
      ctx.fillStyle = '#ffd94d';
      ctx.font = `bold 19px ${TITLE_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('All three rivals beaten — the lighthouse stands!', 640, 510);
      ctx.restore();
      ui.rects.rematch = drawButton(430, 540, 200, 48, 'REMATCH', { hover: ui.hoverButton === 'rematch' });
      ui.rects.title = drawButton(650, 540, 200, 48, 'TITLE', { hover: ui.hoverButton === 'title' });
    }
  }

  function drawLoss(app) {
    const game = app.game;
    const ui = app.ui;
    ctx.save();
    rr(ctx, 340, 130, 600, 500, 16);
    ctx.fillStyle = 'rgba(10,20,36,0.94)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#7fb8ff';
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#7fb8ff';
    ctx.font = `bold 52px ${TITLE_FONT}`;
    ctx.shadowColor = 'rgba(47,157,255,0.5)';
    ctx.shadowBlur = 22;
    ctx.fillText('THE TIDE TAKES YOU', 640, 230);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#eef4ff';
    ctx.font = `italic 22px ${TITLE_FONT}`;
    ctx.fillText(`${game.rival.name} drowns the light — this time.`, 640, 278);
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 30px ${BODY_FONT}`;
    ctx.fillText(`Score ${game.score}`, 640, 356);
    ctx.fillStyle = '#9fb4cc';
    ctx.font = `16px ${BODY_FONT}`;
    ctx.fillText(`You fell in round ${game.round}. The tide keeps no grudges — try again.`, 640, 400);
    ctx.restore();
    ui.rects.retry = drawButton(430, 470, 200, 54, '↻  RETRY', { primary: true, hover: ui.hoverButton === 'retry' });
    ui.rects.title = drawButton(650, 470, 200, 54, 'TITLE', { hover: ui.hoverButton === 'title' });
  }

  function drawHelp(app) {
    ctx.save();
    ctx.fillStyle = 'rgba(4,10,20,0.82)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#0e2233';
    rr(ctx, 340, 110, 600, 560, 14);
    ctx.fill();
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffd94d';
    ctx.font = `bold 28px ${TITLE_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('How to play', 640, 160);
    const lines = [
      ['Goal', 'Bring the rival to 0 HP before yours reaches 0.'],
      ['Energy', 'Each turn you gain energy (3, growing to 6) and draw 2 cards.'],
      ['Cards', 'A card costs energy (gold gem). Tide cards cost 1 less in Tide Phase.'],
      ['Resonance', 'Play 2 cards of one suit in a turn to spark its Resonance; 3 calls a Triad.'],
      ['Tide dial', 'Each round the tide turns: Ember +1 strike · Tide −1 cost · Thorn +1 thorn · Star +2 shield/heal.'],
      ['Intent', 'Watch the rival’s intent bubble — shield a big strike, cleanse thorns.'],
      ['Thorns', 'Thorns bite at the end of your turn, then halve. Cleanse removes them.'],
      ['Keys', '1–8 select a card · Enter play it · Space end turn · P pause · M mute'],
    ];
    ctx.textAlign = 'left';
    lines.forEach(([head, body], i) => {
      const y = 205 + i * 52;
      ctx.fillStyle = '#ffd94d';
      ctx.font = `bold 16px ${BODY_FONT}`;
      ctx.fillText(head, 380, y);
      ctx.fillStyle = '#d7e3f2';
      ctx.font = `15px ${BODY_FONT}`;
      const wrapped = wrapText(ctx, body, 520);
      wrapped.slice(0, 2).forEach((line, li) => ctx.fillText(line, 380, y + 22 + li * 18));
    });
    ctx.restore();
    app.ui.rects.close = drawButton(560, 700 - 40 + 20, 160, 44, 'CLOSE', { primary: true, hover: app.ui.hoverButton === 'close', small: true });
  }

  function drawPaused(app) {
    drawDuel(app);
    ctx.save();
    ctx.fillStyle = 'rgba(4,10,20,0.7)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#eef4ff';
    ctx.font = `bold 52px ${TITLE_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', 640, 380);
    ctx.fillStyle = '#9fb4cc';
    ctx.font = `18px ${BODY_FONT}`;
    ctx.fillText('Press P to resume', 640, 424);
    ctx.restore();
  }

  function step(dt) {
    time += dt;
    if (shake > 0) shake = Math.max(0, shake - dt * 22);
    for (let i = floaters.length - 1; i >= 0; i -= 1) {
      floaters[i].t += dt;
      floaters[i].y -= dt * 46;
      if (floaters[i].t > 1.4) floaters.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      if (p.t > p.life) particles.splice(i, 1);
    }
  }

  function drawFloaters() {
    for (const f of floaters) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - f.t / 1.4);
      ctx.fillStyle = f.color;
      ctx.font = `bold ${f.big ? 30 : 20}px ${BODY_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.7)';
      ctx.shadowBlur = 6;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }

  function drawParticles() {
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  return {
    draw(app, dt) {
      step(dt);
      ctx.save();
      if (shake > 0) {
        ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      }
      drawBackground(app);
      app.ui.rects = {};
      if (app.screen === SCREEN_TITLE) drawTitle(app);
      else if (app.screen === SCREEN_SELECT) drawSelect(app);
      else if (app.screen === SCREEN_DUEL || app.screen === SCREEN_PAUSED) {
        if (app.screen === SCREEN_PAUSED) drawPaused(app);
        else drawDuel(app);
      } else if (app.screen === SCREEN_WIN) {
        drawWin(app);
        drawParticles();
      } else if (app.screen === SCREEN_LOSS) {
        drawLoss(app);
      }
      if (app.screen === SCREEN_HELP) {
        if (app.game) drawDuel(app);
        else drawTitle(app);
        drawHelp(app);
      }
      drawFloaters();
      ctx.restore();
    },
    addFloater,
    addShake,
    addPhaseSweep,
    burstEmbers,
    handCardRect,
    drawCardFace,
    drawCardBack,
  };
}
