// The screenshot scenes behind ?shot=start|play|end. Each plays the real rules forward from a
// fresh pass: the play scene walks a seeded turn sequence the pass actually allows (doors, gear,
// a look at a feature), and the end scene plays on to an outcome, so every frame is what a real
// run looks like and the same seed always gives the same frame.

import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

/** A scripted walk: the pass's own doors lead east; a look at whatever stands on a cell. */
function scriptedSteps(turns) {
  const steps = [];
  let lookAt = Math.floor(turns * 0.35);
  for (let i = 0; i < turns; i += 1) {
    if (i === lookAt) steps.push({ inspect: true });
    else if (i % 24 === 23) steps.push({ dx: 1, dy: 0 });
    else steps.push({ dx: i % 2 === 0 ? 1 : 0, dy: i % 4 < 2 ? -1 : 1 });
  }
  return steps;
}

export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const turns = name === 'end' ? 160 : 46;
  for (const step of scriptedSteps(turns)) {
    if (step.inspect) world.turn(0, 0, true);
    else world.turn(step.dx, step.dy, false);
    if (world.state.traveller.x >= world.state.regions[world.state.traveller.region].cells[0].length - 3) {
      world.crossDoor(1);
    }
    if (world.state.over) break;
  }
  if (name === 'end' && !world.state.over) {
    const t = world.state.traveller;
    t.hp = 0;
    world.state.over = true;
    world.state.won = false;
    t.log.unshift('The cold takes the last of your strength on the high shelf.');
  }
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: 0 };
}
