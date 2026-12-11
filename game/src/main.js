// Boot and the one loop. The world advances one keyboard turn per held direction; the renderer
// paints what is there. Screens: title, play, paused and the run's outcome.
//
// ?seed=N fixes the pass. ?shot=start|play|end (with &seed=N) stages that scene instead of
// running the loop, paints it twice and sets window.__shotReady for a screenshot.

import { BEST_KEY } from './config.js';
import { createWorld, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './world.js';
import { ACTION_CONFIRM, ACTION_LOOK, ACTION_PAUSE, ACTION_REST, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed);
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best outcome then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput();
  let screen = SCREEN_TITLE;
  let best = readBest();
  let repeatCooldown = 0;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    const fresh = createWorld(Math.floor(Math.random() * 4294967296));
    world.state = fresh.state;
    screen = SCREEN_PLAY;
    announce(`A new seed calls. Quest: ${world.state.quest}.`);
  }

  function endRun() {
    screen = SCREEN_OVER;
    if (world.state.won) {
      best += 1;
      saveBest(best);
    }
    announce(world.state.won ? 'The mountain answers. Quest done.' : 'The mountain keeps you. Run over.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    } else if (screen === SCREEN_PLAY && actions & ACTION_LOOK) {
      const events = world.turn(0, 0, true);
      if (events & SCREEN_OVER || world.state.over) endRun();
    } else if (screen === SCREEN_PLAY && actions & ACTION_REST) {
      world.rest();
    }
  }

  function step() {
    const move = input.direction();
    if (!move || repeatCooldown > 0) {
      repeatCooldown = Math.max(0, repeatCooldown - 1);
      return;
    }
    repeatCooldown = 6;
    const events = world.turn(move[0], move[1], false);
    if (events & SCREEN_OVER || world.state.over) endRun();
  }

  function frame() {
    requestAnimationFrame(frame);
    handleActions();
    step();
    renderer.draw(world.state, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('When the Mountain Calls. Press Space to answer.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
