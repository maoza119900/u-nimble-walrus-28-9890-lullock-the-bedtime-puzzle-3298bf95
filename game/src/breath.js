// The closing breathing cue: four slow breaths, in and then out, and then goodnight.
// It is the only thing the session ends on — no score, no summary, just breath.

import { BREATH } from './config.js';

/** A fresh breathing cue, not yet started. */
export function createBreath() {
  return {
    /** Seconds since the cue began. */
    elapsed: 0,
    /** Which breath we are on, from 0. */
    breath: 0,
    /** 'in', 'out' or 'rest'. */
    phase: 'in',
    /** Seconds into the current phase. */
    phaseTime: 0,
    /** The last phase the caller was told about, so it can chime on change. */
    announced: null,
  };
}

/** Advance the cue one fixed step. Returns true on the step a breath finishes. */
export function stepBreath(cue, dt) {
  cue.elapsed += dt;
  cue.phaseTime += dt;
  const length = cue.phase === 'in' ? BREATH.inSeconds : cue.phase === 'out' ? BREATH.outSeconds : BREATH.restSeconds;
  if (cue.phaseTime < length) return false;
  cue.phaseTime = 0;
  if (cue.phase === 'in') {
    cue.phase = 'out';
  } else if (cue.phase === 'out') {
    cue.breath += 1;
    if (cue.breath >= BREATH.breaths) return true;
    cue.phase = 'rest';
  } else {
    cue.phase = 'in';
  }
  return false;
}

/** Is the cue finished — all four breaths breathed? */
export function breathDone(cue) {
  return cue.breath >= BREATH.breaths;
}

/** How far through the current phase, 0 to 1. */
export function phaseProgress(cue) {
  const length = cue.phase === 'in' ? BREATH.inSeconds : cue.phase === 'out' ? BREATH.outSeconds : BREATH.restSeconds;
  return Math.max(0, Math.min(1, cue.phaseTime / length));
}

/**
 * The circle's size as a fraction of its full size: it grows as you breathe in, holds,
 * and shrinks as you breathe out. Never snaps, never flashes.
 */
export function breathRadius(cue) {
  if (cue.phase === 'in') return 0.45 + 0.55 * phaseProgress(cue);
  if (cue.phase === 'out') return 1 - 0.55 * phaseProgress(cue);
  return cue.breath === 0 ? 0.45 : 1;
}

/** The words the screen shows for this moment of the cue. */
export function breathWords(cue) {
  if (cue.phase === 'in') return 'breathe in…';
  if (cue.phase === 'out') return '…and out';
  return 'rest';
}
