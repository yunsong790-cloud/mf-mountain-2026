// The renderer: the pass drawn as ASCII on a canvas, the traveller's state in a sidebar, the
// recent log underneath. Glyphs colour the mountain: peaks pale, hazards cold, features gold.

import { FIELD, MAP, PALETTE, FONT, PLAYER } from './config.js';

const GLYPH_COLOUR = {
  '^': '#7d8794',
  '%': '#636e7c',
  '.': '#3c4452',
  ',': '#55606f',
  '~': '#3fa9f5',
  '#': '#2b3542',
  '"': '#9b7bd4',
  '*': '#bfe3ff',
  '>': '#f2c94c',
  '@': '#4fc3f7',
  r: '#7bc96f', l: '#f2c94c', c: '#9b7bd4', s: '#e5534b', k: '#bfe3ff',
};

const QUEST_NAMES = { relic: 'Recover the true relic', curse: 'Break the curse at the shrine', beast: 'Drive out the beast' };

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;

  function resize() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.style.transform = `scale(${scale})`;
    canvas.style.transformOrigin = 'top left';
  }
  window.addEventListener('resize', resize);
  resize();

  function draw(state, screen, best) {
    const { regions, traveller: t, quest, seed, over, won } = state;
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textBaseline = 'top';

    // The map panel.
    const panelX = 16;
    const panelY = 16;
    const panelW = MAP.cols * MAP.cell + 24;
    const panelH = MAP.rows * MAP.cell + 24;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(panelX, panelY, panelW, panelH);
    ctx.font = `${MAP.font}px ${FONT}`;
    const region = regions[t.region];
    for (let y = 0; y < MAP.rows; y += 1) {
      for (let x = 0; x < MAP.cols; x += 1) {
        const glyph = t.x === x && t.y === y && screen !== 'title' && screen !== 'over' ? PLAYER.glyph : region.cells[y][x];
        let colour = GLYPH_COLOUR[glyph] ?? PALETTE.text;
        if (glyph === '.' || glyph === ',') colour = PALETTE.muted;
        ctx.fillStyle = colour;
        ctx.fillText(glyph, panelX + 12 + x * MAP.cell, panelY + 12 + y * MAP.cell);
      }
    }

    // The sidebar: seed, quest, region, strength, gear, turns.
    const sideX = panelX + panelW + 20;
    const line = (text, index, colour, font) => {
      ctx.fillStyle = colour ?? PALETTE.text;
      ctx.font = font ?? `16px ${FONT}`;
      ctx.fillText(text, sideX, panelY + index * 24);
    };
    line(`WHEN THE MOUNTAIN CALLS`, 0, PALETTE.accent, `bold 20px ${FONT}`);
    line(`seed ${seed}   region ${t.region + 1}/9 - ${region.name}`, 2, PALETTE.muted);
    line(`quest: ${QUEST_NAMES[quest]}`, 4, PALETTE.gold);
    line(`strength ${'\u2665'.repeat(Math.max(0, t.hp))}${'\u00b7'.repeat(Math.max(0, PLAYER.maxHp - t.hp))}`, 6, t.hp <= 3 ? PALETTE.danger : PALETTE.text);
    line(`gear: ${t.gear.length ? t.gear.join(', ') : 'none'}`, 8, PALETTE.good);
    line(`turns ${t.turns}   clue ${t.clueRead ? 'read' : 'unread'}${t.lieSeen ? '   lie seen' : ''}`, 10, PALETTE.muted);
    if (best) line(`runs won ${best}`, 12, PALETTE.muted);
    line('move  arrows / WASD', 15, PALETTE.muted, `14px ${FONT}`);
    line('look  E     rest  R', 16, PALETTE.muted, `14px ${FONT}`);
    line('pause  P     new run  N', 17, PALETTE.muted, `14px ${FONT}`);

    // The log.
    const logY = panelY + panelH + 14;
    ctx.font = `15px ${FONT}`;
    t.log.slice(0, 3).forEach((text, i) => {
      ctx.fillStyle = i === 0 ? PALETTE.text : PALETTE.muted;
      ctx.fillText(text.slice(0, 92), panelX + 4, logY + i * 22);
    });

    if (screen === 'title') {
      ctx.fillStyle = 'rgba(13, 15, 20, 0.82)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.fillStyle = PALETTE.accent;
      ctx.font = `bold 44px ${FONT}`;
      ctx.fillText('WHEN THE MOUNTAIN CALLS', FIELD.width / 2 - 330, FIELD.height / 2 - 80);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `20px ${FONT}`;
      ctx.fillText('An ASCII roguelike of nine linked regions. One quest per seed.', FIELD.width / 2 - 330, FIELD.height / 2 - 10);
      ctx.fillText('Read the true clue. Trust no carved lie. Gear gates the danger.', FIELD.width / 2 - 330, FIELD.height / 2 + 24);
      ctx.fillText('And when you walk back - the pass does not wait for you.', FIELD.width / 2 - 330, FIELD.height / 2 + 58);
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `bold 22px ${FONT}`;
      ctx.fillText('Press Space to answer the call.', FIELD.width / 2 - 330, FIELD.height / 2 + 110);
    }
    if (screen === 'paused') {
      ctx.fillStyle = 'rgba(13, 15, 20, 0.6)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 30px ${FONT}`;
      ctx.fillText('Paused', FIELD.width / 2 - 50, FIELD.height / 2 - 20);
    }
    if (screen === 'over') {
      const verdict = won ? 'THE MOUNTAIN ANSWERS' : 'THE MOUNTAIN KEEPS YOU';
      ctx.fillStyle = 'rgba(13, 15, 20, 0.85)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.fillStyle = won ? PALETTE.good : PALETTE.danger;
      ctx.font = `bold 40px ${FONT}`;
      ctx.fillText(verdict, FIELD.width / 2 - 300, FIELD.height / 2 - 90);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `20px ${FONT}`;
      ctx.fillText(`seed ${seed}   quest: ${QUEST_NAMES[quest]}`, FIELD.width / 2 - 300, FIELD.height / 2 - 10);
      ctx.fillText(`turns taken ${t.turns}   regions reached ${t.region + 1}   gear ${t.gear.join(', ') || 'none'}`, FIELD.width / 2 - 300, FIELD.height / 2 + 24);
      ctx.fillText(won ? 'You turned back with what you came for.' : 'Your run ends on the pass. Another seed will call.', FIELD.width / 2 - 300, FIELD.height / 2 + 58);
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `bold 22px ${FONT}`;
      ctx.fillText('Press Space for a new run.', FIELD.width / 2 - 300, FIELD.height / 2 + 110);
    }
  }
  return { draw };
}
