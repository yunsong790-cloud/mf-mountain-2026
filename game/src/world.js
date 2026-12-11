// The world and its turns. One key press is one turn: the traveller moves, hazards bite where
// gear is missing, features answer inspection, and walking back through the pass changes it -
// rockslides reroute old ground and open shortcuts the first pass did not show.

import { PLAYER, TURNS } from './config.js';
import { createPass } from './worldgen.js';
import { createRandom, randInt } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_HURT = 1;
export const EVENT_QUEST_DONE = 2;
export const EVENT_OVER = 4;
export const EVENT_SHIFTED = 8;

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const GATE_NAMES = { rope: 'chasms', lantern: 'dark caves', charm: 'cursed fog', spear: 'the beast', cloak: 'the cold' };

function createTraveller(pass) {
  return {
    region: pass.start.region,
    x: pass.start.x,
    y: pass.start.y,
    hp: PLAYER.maxHp,
    gear: [],
    turns: 0,
    clueRead: false,
    lieSeen: false,
    questDone: false,
    shifted: new Set(),
    log: ['The mountain calls. Nine regions between you and the high court.'],
  };
}

function say(traveller, message) {
  traveller.log.unshift(message);
  if (traveller.log.length > 7) traveller.log.length = 7;
}

export function createWorld(seed) {
  const random = createRandom(seed);
  const pass = createPass(random);
  const traveller = createTraveller(pass);
  const state = { seed, quest: pass.quest, regions: pass.regions, traveller, over: false, won: false, steps: 0 };
  return {
    state,
    reset() {
      const fresh = createWorld(seed);
      this.state = fresh.state;
    },
    /**
     * One keyboard turn. `dx`, `dy` move the traveller; `inspect` reads or uses what stands there.
     * Returns the OR of the EVENT_* flags this turn raised.
     */
    turn(dx, dy, inspect) {
      const t = this.state.traveller;
      let events = EVENT_NONE;
      if (this.state.over) return events;
      t.turns += 1;
      const region = this.state.regions[t.region];
      if (inspect) {
        events |= this.inspect();
        return events;
      }
      if (dx !== 0 || dy !== 0) {
        const nx = Math.min(region.cells[0].length - 2, Math.max(1, t.x + dx));
        const ny = Math.min(region.cells.length - 2, Math.max(1, t.y + dy));
        const glyph = region.cells[ny][nx];
        if (glyph === '^' || glyph === '%') {
          say(t, 'The rock walls you out. Find the path that threads it.');
        } else {
          t.x = nx;
          t.y = ny;
          events |= this.enter(glyph);
        }
      }
      this.state.steps += 1;
      return events;
    },
    /** What walking onto a glyph does: hazards bite unless gear gates them. */
    enter(glyph) {
      const t = this.state.traveller;
      let events = EVENT_NONE;
      const has = (name) => t.gear.includes(name);
      if (glyph === '~') {
        if (has('rope')) say(t, 'You rope down and climb out of the chasm, unhurt.');
        else {
          t.hp -= PLAYER.chasmDamage;
          say(t, `A chasm. No rope - the fall costs ${PLAYER.chasmDamage} strength.`);
          events |= EVENT_HURT;
        }
      } else if (glyph === '#') {
        if (has('lantern')) say(t, 'Your lantern holds the dark back. You pass through.');
        else {
          t.hp -= PLAYER.fogDamage;
          say(t, 'A cave without light. You feel your way and lose your footing.');
          events |= EVENT_HURT;
        }
      } else if (glyph === '"') {
        if (has('charm')) say(t, 'The charm hums; the cursed fog thins around you.');
        else {
          t.hp -= PLAYER.fogDamage;
          say(t, 'Cursed fog seeps in. It gnaws at you.');
          events |= EVENT_HURT;
        }
      } else if (glyph === '*') {
        if (has('cloak')) say(t, 'The cloak holds the cold out.');
        else {
          t.hp -= PLAYER.coldDamage;
          say(t, 'The cold bites through you.');
          events |= EVENT_HURT;
        }
      } else if (random() < 0.06) {
        t.hp -= PLAYER.rockDamage;
        say(t, 'Loose rock comes down. It finds you.');
        events |= EVENT_HURT;
      }
      this.featureAt();
      if (t.hp <= 0) {
        this.state.over = true;
        this.state.won = false;
        events |= EVENT_OVER;
        say(t, 'The mountain takes you. Your run ends here.');
      }
      return events;
    },
    /** Features on the traveller's own cell announce themselves once, on arrival. */
    featureAt() {
      const t = this.state.traveller;
      const region = this.state.regions[t.region];
      const feature = region.features.find((f) => f.x === t.x && f.y === t.y);
      if (!feature) return EVENT_NONE;
      if (feature.kind === 'gear' && !t.gear.includes(feature.name)) {
        t.gear.push(feature.name);
        say(t, `You pick up the ${feature.name}. ${GATE_NAMES[feature.name]} are no longer beyond you.`);
      }
      return EVENT_NONE;
    },
    /** Inspect (E): read clues, take what the quest needs, face the beast. */
    inspect() {
      const t = this.state.traveller;
      const region = this.state.regions[t.region];
      const feature = region.features.find((f) => f.x === t.x && f.y === t.y);
      let events = EVENT_NONE;
      if (!feature) {
        say(t, 'Nothing but stone and wind here.');
        return events;
      }
      if (feature.kind === 'clue') {
        t.clueRead = true;
        say(t, `A true inscription: what you seek stands in region ${feature.truth + 1} of nine.`);
      } else if (feature.kind === 'lie') {
        t.lieSeen = true;
        say(t, `A weathered claim: "it waits in region ${feature.truth + 1}." The letters sit wrong - someone carved a lie.`);
      } else if (feature.kind === 'decoy-relic' || feature.kind === 'relic') {
        const truth = this.state.regions.findIndex((r) => r.features.some((f) => f.kind === 'relic'));
        const isTrue = feature.kind === 'relic' && t.region === truth;
        if (this.state.quest !== 'relic') say(t, 'A pretty trinket, not what the mountain asks for.');
        else if (isTrue) {
          t.questDone = true;
          this.state.won = true;
          this.state.over = true;
          events |= EVENT_QUEST_DONE | EVENT_OVER;
          say(t, 'The true relic, warm to the touch. You have what you came for.');
        } else say(t, 'A relic - but the clue you read does not name this region. A forgery.');
      } else if (feature.kind === 'shrine' || feature.kind === 'decoy-shrine') {
        const truth = this.state.regions.findIndex((r) => r.features.some((f) => f.kind === 'shrine'));
        const isTrue = feature.kind === 'shrine' && t.region === truth;
        if (this.state.quest !== 'curse') say(t, 'A quiet shrine. It asks nothing of you.');
        else if (isTrue && t.gear.includes('charm')) {
          t.questDone = true;
          this.state.won = true;
          this.state.over = true;
          events |= EVENT_QUEST_DONE | EVENT_OVER;
          say(t, 'You set the charm on the shrine. The curse breaks like thin ice.');
        } else if (isTrue) say(t, 'The cursed shrine. Without a charm, touching it would end you.');
        else say(t, 'A shrine - but an honest one, not the cursed one the clue names.');
      } else if (feature.kind === 'beast' || feature.kind === 'decoy-beast') {
        const truth = this.state.regions.findIndex((r) => r.features.some((f) => f.kind === 'beast'));
        const isTrue = feature.kind === 'beast' && t.region === truth;
        if (this.state.quest !== 'beast') say(t, 'Tracks, old ones. Whatever passed is gone.');
        else if (isTrue && t.gear.includes('spear')) {
          t.questDone = true;
          this.state.won = true;
          this.state.over = true;
          events |= EVENT_QUEST_DONE | EVENT_OVER;
          say(t, 'The beast charges; your spear holds. It yields the pass.');
        } else if (isTrue) {
          t.hp -= PLAYER.wolfDamage * 2;
          say(t, 'The beast charges and you are bare-handed. You barely crawl away.');
          events |= EVENT_HURT;
          if (t.hp <= 0) {
            this.state.over = true;
            this.state.won = false;
            events |= EVENT_OVER;
          }
        } else say(t, 'A lair - but an empty one. The clue names another region.');
      }
      return events;
    },
    /**
     * Crossing a region door moves along the chain; walking back after the pass has shifted
     * reroutes ground: rockslides close the old corridor and scree opens a new one.
     */
    crossDoor(direction) {
      const t = this.state.traveller;
      const region = this.state.regions[t.region];
      let next = -1;
      if (direction < 0 && region.west) next = t.region - 1;
      if (direction > 0 && region.east) next = t.region + 1;
      if (next < 0) {
        say(t, 'No way through on that side. The pass runs east and west.');
        return EVENT_NONE;
      }
      t.region = next;
      t.x = direction < 0 ? this.state.regions[next].cells[0].length - 2 : 2;
      t.y = this.state.regions[next].doorY;
      let events = EVENT_NONE;
      if (t.turns > 40 && !t.shifted.has(next)) {
        // The pass changes when walked back: reroute one band in the region you re-enter.
        t.shifted.add(next);
        const reroute = this.state.regions[next];
        const y = 2 + randInt(createRandom(this.state.seed + t.turns), reroute.cells.length - 4);
        for (let x = 2; x < reroute.cells[0].length - 2; x += 1) {
          if (reroute.cells[y][x] === '%') reroute.cells[y][x] = ',';
          else if (reroute.cells[y][x] === '.' || reroute.cells[y][x] === ',') reroute.cells[y][x] = '%';
        }
        for (let x = 2; x < reroute.cells[0].length - 2; x += 1) if (reroute.cells[reroute.doorY][x] === '%') reroute.cells[reroute.doorY][x] = ',';
        say(t, 'The ground has moved while you were away. Rockslide closes the old line; scree opens another.');
        events |= EVENT_SHIFTED;
      } else {
        say(t, `You walk into ${this.state.regions[next].name}.`);
      }
      return events;
    },
    /** Rest for five turns and heal one strength. */
    rest() {
      const t = this.state.traveller;
      t.turns += TURNS.restHeal;
      t.hp = Math.min(PLAYER.maxHp, t.hp + 1);
      say(t, 'You rest against the rock. One strength returns.');
      return EVENT_NONE;
    },
  };
}
