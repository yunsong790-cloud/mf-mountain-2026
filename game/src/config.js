// Tuning and colours for When the Mountain Calls, in one place. The playfield is a fixed
// 1280x720 logical area the renderer scales to the window; the ASCII map is 62x24 glyphs.

export const FIELD = { width: 1280, height: 720 };

/** Fixed simulation step: keyboard turns are discrete, but animations and the loop use it. */
export const STEP = 1 / 60;

/** The ASCII map viewport, in glyphs, and the glyph cell size on the canvas. */
export const MAP = { cols: 62, rows: 24, cell: 16, font: 15 };

export const PLAYER = {
  glyph: '@',
  maxHp: 10,
  /** Damage a rockslide, wolf or cursed fog deals per event. */
  rockDamage: 2,
  wolfDamage: 2,
  fogDamage: 1,
  chasmDamage: 3,
  coldDamage: 1,
};

/** The nine regions of the pass, generated as a chain of connected maps. */
export const REGIONS = { count: 9, cols: 62, rows: 24 };

/** Turn costs: walking one cell is one turn; inspecting is one; resting heals for five. */
export const TURNS = { restHeal: 5 };

export const GEAR = {
  rope: { glyph: 'r', name: 'rope', gates: 'chasm' },
  lantern: { glyph: 'l', name: 'lantern', gates: 'dark' },
  charm: { glyph: 'c', name: 'charm', gates: 'fog' },
  spear: { glyph: 's', name: 'spear', gates: 'beast' },
  cloak: { glyph: 'k', name: 'cloak', gates: 'cold' },
};

export const QUEST_KINDS = ['relic', 'curse', 'beast'];

export const PALETTE = {
  backdrop: '#0d0f14',
  panel: '#161a22',
  text: '#e8ecf2',
  muted: '#8b93a3',
  accent: '#4fc3f7',
  danger: '#e5534b',
  good: '#7bc96f',
  gold: '#f2c94c',
};

export const FONT = 'monospace, "Courier New", Courier';

/** The best outcome is kept between visits, per seed (this browser only). */
export const BEST_KEY = 'when-the-mountain-calls.best';
