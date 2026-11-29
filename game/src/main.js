// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The session moves between five screens: title, play, paused, breathing cue and
// goodnight. There is no score, no timer and no fail state anywhere in the loop.
//
// ?seed=N fixes the night sky. ?shot=start|play|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.

import { RING, STEP } from './config.js';
import { createRandom } from './random.js';
import { createLullaby } from './audio.js';
import { createBreath, stepBreath, breathDone } from './breath.js';
import { allSettled, createPuzzle, aimAt, settle, soundLevel, stepPuzzle } from './puzzle.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_BREATH, SCREEN_DONE, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;
/** How far a tap may be from a petal's centre to count as tapping that petal. */
const TAP_RADIUS = 34;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const lullaby = createLullaby();

function runShot(name) {
  const random = createRandom(seed);
  const staged = stageShot(name, random);
  const renderer = createRenderer(canvas, createRandom(seed));
  let painted = 0;
  function paint() {
    renderer.draw(staged.puzzle, staged.screen, 6, staged.cue);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const random = createRandom(seed);
  const renderer = createRenderer(canvas, createRandom(seed + 1));
  const input = createInput(canvas);
  let puzzle = createPuzzle(random);
  let cue = null;
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let time = 0;

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  /** Start the hum at the session's current loudness (a gesture has just happened). */
  function wakeSound() {
    if (lullaby.ensureStarted()) lullaby.setLevel(soundLevel(puzzle));
  }

  function startSession() {
    wakeSound();
    screen = SCREEN_PLAY;
    announce('Playing. Turn the ring, settle each petal at the glow.');
  }

  function beginBreath() {
    cue = createBreath();
    screen = SCREEN_BREATH;
    announce('The ring is full. Breathe in… and out.');
  }

  /** A tap on a petal asks the ring to bring it to the gate; a tap on the gate settles. */
  function handleTap(tap) {
    if (tap === null || screen !== SCREEN_PLAY) return;
    const point = renderer.toField(tap.x, tap.y);
    const dx = point.x - RING.centreX;
    const dy = point.y - RING.centreY;
    const distance = Math.hypot(dx, dy);
    // A tap on the ring's bottom, near the gate, is a settle.
    if (distance > RING.radius - 60 && distance < RING.radius + 60 && dy > 0) {
      const settled = settle(puzzle);
      if (settled !== null) {
        lullaby.chime();
        lullaby.setLevel(soundLevel(puzzle));
        if (allSettled(puzzle)) beginBreath();
      }
      return;
    }
    // Otherwise, a tap near a drifting petal asks for that petal.
    for (const petal of puzzle.petals) {
      if (petal.settled) continue;
      const px = RING.centreX + Math.cos(petal.orbit) * RING.petalOrbit;
      const py = RING.centreY + Math.sin(petal.orbit) * RING.petalOrbit;
      if (Math.hypot(point.x - px, point.y - py) <= TAP_RADIUS) {
        aimAt(puzzle, petal);
        return;
      }
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      wakeSound();
      if (screen === SCREEN_TITLE) startSession();
      else if (screen === SCREEN_PLAY) {
        const settled = settle(puzzle);
        if (settled !== null) {
          lullaby.chime();
          lullaby.setLevel(soundLevel(puzzle));
          if (allSettled(puzzle)) beginBreath();
        }
      } else if (screen === SCREEN_DONE) {
        puzzle = createPuzzle(createRandom(Math.floor(Math.random() * 4294967296)));
        cue = null;
        screen = SCREEN_TITLE;
        announce('Lullock. Press Space or click to begin.');
      }
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
    handleTap(input.takeTap());
  }

  function step() {
    time += STEP;
    if (screen === SCREEN_TITLE) {
      stepPuzzle(puzzle, STEP, 0, 0);
      return;
    }
    if (screen === SCREEN_PLAY) {
      stepPuzzle(puzzle, STEP, input.direction(), input.takeDrag());
      return;
    }
    if (screen === SCREEN_BREATH && cue !== null) {
      if (cue.phase !== cue.announced) {
        cue.announced = cue.phase;
        lullaby.breathSwell(cue.phase === 'in');
      }
      if (stepBreath(cue, STEP)) {
        screen = SCREEN_DONE;
        announce('Goodnight. Press Space to begin again.');
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY || screen === SCREEN_BREATH) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY || screen === SCREEN_BREATH)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(puzzle, screen, time, cue);
  }

  // Leaving the tab pauses a running session rather than letting the ring turn unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Lullock. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
