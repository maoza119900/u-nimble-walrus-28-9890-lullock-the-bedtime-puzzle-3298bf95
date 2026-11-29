// The ring puzzle itself: eight petals, eight hollows on a slowly turning ring, and a
// glowing gate at the bottom where a petal is settled. Nothing here hurries the player:
// a hollow missed at the gate simply comes around again, and a settle that finds no
// hollow in the gate does nothing at all — there is no wrong move to punish.

import { DIM, GATE, PETALS, RING } from './config.js';

const TWO_PI = Math.PI * 2;

/** The shortest signed distance between two angles, in (-PI, PI]. */
export function angleDistance(from, to) {
  let d = (to - from) % TWO_PI;
  if (d > Math.PI) d -= TWO_PI;
  if (d <= -Math.PI) d += TWO_PI;
  return d;
}

/** A fresh puzzle: the ring half-turned, the petals scattered on their orbit. */
export function createPuzzle(random) {
  const petals = [];
  for (let index = 0; index < PETALS; index += 1) {
    petals.push({
      index,
      /** The petal's hollow sits at this angle on the ring. */
      home: (index / PETALS) * TWO_PI,
      /** Where the petal drifts on its orbit, slowly wandering as it waits. */
      orbit: (index / PETALS) * TWO_PI + (random() - 0.5) * 0.7,
      drift: (random() - 0.5) * 0.05,
      settled: false,
    });
  }
  return {
    /** How far the ring has turned. */
    angle: 0.6,
    /** The petal the ring is easing toward the gate, or null. */
    target: null,
    petals,
    /** Seconds since the session began. */
    elapsed: 0,
  };
}

/** The screen angle of a petal's hollow, with the ring's turn applied. */
export function hollowAngle(puzzle, petal) {
  return petal.home + puzzle.angle;
}

/** Is this petal's hollow inside the settling gate right now? */
export function inGate(puzzle, petal) {
  return Math.abs(angleDistance(hollowAngle(puzzle, petal), GATE.angle)) <= GATE.halfWidth;
}

/** The unsettled petal whose hollow is nearest the gate's centre, or null. */
export function nearestInGate(puzzle) {
  let best = null;
  let bestDistance = Infinity;
  for (const petal of puzzle.petals) {
    if (petal.settled) continue;
    const distance = Math.abs(angleDistance(hollowAngle(puzzle, petal), GATE.angle));
    if (distance <= GATE.halfWidth && distance < bestDistance) {
      best = petal;
      bestDistance = distance;
    }
  }
  return best;
}

/**
 * Ask the ring to bring this petal's hollow to the gate: the ring eases toward it on
 * its own, so a tap on a petal is a gentle request, never a snap.
 */
export function aimAt(puzzle, petal) {
  puzzle.target = petal.home;
}

/**
 * Advance the puzzle one fixed step. `turn` is -1, 0 or 1 from held keys; `drag` is a
 * horizontal drag in canvas pixels, turned into a small rotation. The ring always
 * drifts on its own, so it never sits still.
 */
export function stepPuzzle(puzzle, dt, turn, drag) {
  puzzle.elapsed += dt;
  let speed = RING.drift + turn * RING.turnSpeed;
  if (puzzle.target !== null) {
    const wanted = GATE.angle - puzzle.target;
    const distance = angleDistance(puzzle.angle, wanted);
    const toward = Math.max(-RING.easeSpeed, Math.min(RING.easeSpeed, distance * 1.2));
    speed += toward;
    if (Math.abs(distance) < 0.02) puzzle.target = null;
  }
  puzzle.angle = (puzzle.angle + speed * dt) % TWO_PI;
  // Dragging turns the ring by hand: a full screen width is about half a turn.
  puzzle.angle = (puzzle.angle + (drag / 1280) * Math.PI) % TWO_PI;
  for (const petal of puzzle.petals) {
    if (!petal.settled) petal.orbit = (petal.orbit + petal.drift * dt) % TWO_PI;
  }
}

/**
 * Settle the petal nearest the gate, if one is there. Returns the petal, or null when
 * nothing is in the gate — a quiet no-op, never a mistake.
 */
export function settle(puzzle) {
  const petal = nearestInGate(puzzle);
  if (petal === null) return null;
  petal.settled = true;
  if (puzzle.target === petal.home) puzzle.target = null;
  return petal;
}

/** How many petals are resting in the ring. */
export function settledCount(puzzle) {
  let count = 0;
  for (const petal of puzzle.petals) if (petal.settled) count += 1;
  return count;
}

/** 0 at the start, 1 when every petal is resting. */
export function progress(puzzle) {
  return settledCount(puzzle) / PETALS;
}

/** 0 at the start, 1 at the darkest, quietest end of the session. */
export function dimLevel(puzzle) {
  return progress(puzzle) * DIM.light;
}

/** The hum's loudness, 1 at the start, fading as petals rest. */
export function soundLevel(puzzle) {
  return 1 - progress(puzzle) * DIM.sound;
}

export function allSettled(puzzle) {
  return settledCount(puzzle) === PETALS;
}
