// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules
// forward from a fresh puzzle for a fixed number of steps, steered by a simple autopilot
// (pick the next resting petal, ease its hollow to the gate, settle it when it arrives),
// so the frame is what a real session looks like and the same seed always gives the
// same frame.

import { STEP } from './config.js';
import { createBreath, stepBreath } from './breath.js';
import { allSettled, createPuzzle, nearestInGate, settle, stepPuzzle, aimAt } from './puzzle.js';
import { SCREEN_BREATH, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** How long each scene plays before its frame is taken. */
const START_SECONDS = 6;
const PLAY_SECONDS = 120;
const END_SECONDS = 300;
const BREATH_SECONDS = 14;

/**
 * One step of the autopilot: if a hollow is in the gate, settle it; otherwise ease the
 * ring toward the next petal still waiting.
 */
function autopilot(puzzle) {
  if (nearestInGate(puzzle) !== null) {
    settle(puzzle);
    return;
  }
  if (puzzle.target !== null) return;
  for (const petal of puzzle.petals) {
    if (!petal.settled) {
      aimAt(puzzle, petal);
      return;
    }
  }
}

/**
 * Set `puzzle` to the named scene (start, play or end; any other name is start) and
 * return the screen to draw over it, plus a breathing cue for the end scene.
 */
export function stageShot(name, random) {
  const puzzle = createPuzzle(random);
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      stepPuzzle(puzzle, STEP, 0, 0);
    }
    return { puzzle, screen: SCREEN_TITLE, cue: null };
  }
  // Play: settle petals until four are resting, then hold the frame mid-session.
  // End: settle every petal first (the ring is slow, so it gets more time), then breathe.
  const limit = name === 'end' ? END_SECONDS : PLAY_SECONDS;
  for (let index = 0; index < limit / STEP; index += 1) {
    autopilot(puzzle);
    stepPuzzle(puzzle, STEP, 0, 0);
    let resting = 0;
    for (const petal of puzzle.petals) if (petal.settled) resting += 1;
    if (name === 'play' && resting >= 4) break;
    if (name === 'end' && allSettled(puzzle)) break;
  }
  if (name === 'play') return { puzzle, screen: SCREEN_PLAY, cue: null };
  // End: every petal resting, then breathe into the second breath.
  const cue = createBreath();
  for (let index = 0; index < BREATH_SECONDS / STEP; index += 1) {
    stepBreath(cue, STEP);
  }
  return { puzzle, screen: SCREEN_BREATH, cue };
}
