// The painting: a night sky, a soft moon-ring with eight hollows, drifting petals, and
// the dimming that deepens as petals rest. Everything is drawn on one canvas in a fixed
// 1280x720 field, scaled to the window, so the picture is the same on any screen.

import { BREATH, FIELD, GATE, PALETTE, RING } from './config.js';
import { breathRadius, breathWords } from './breath.js';
import { dimLevel, hollowAngle, inGate, settledCount } from './puzzle.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_BREATH = 'breath';
export const SCREEN_DONE = 'done';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** A soft five-petal flower, drawn at (x, y) in one colour. */
function drawPetalFlower(ctx, x, y, size, colour, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = colour;
  ctx.shadowColor = colour;
  ctx.shadowBlur = 14;
  for (let lobe = 0; lobe < 5; lobe += 1) {
    const angle = (lobe / 5) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(angle) * size * 0.45, y + Math.sin(angle) * size * 0.45, size * 0.42, size * 0.26, angle, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.arc(x, y, size * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = '#fff8e6';
  ctx.fill();
  ctx.restore();
}

export function createRenderer(canvas, random) {
  const ctx = canvas.getContext('2d');
  // The night sky's stars, fixed for the session: where they are and how they shimmer.
  const stars = [];
  for (let index = 0; index < 110; index += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height * 0.85,
      radius: 0.6 + random() * 1.5,
      phase: random() * Math.PI * 2,
      speed: 0.2 + random() * 0.5,
    });
  }
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    scale = Math.min(width / FIELD.width, height / FIELD.height) * ratio;
    offsetX = (canvas.width - FIELD.width * scale) / 2;
    offsetY = (canvas.height - FIELD.height * scale) / 2;
  }

  /** Convert client pixels to field coordinates. */
  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - (offsetX / (window.devicePixelRatio || 1))) / (scale / (window.devicePixelRatio || 1)),
      y: (clientY - rect.top - (offsetY / (window.devicePixelRatio || 1))) / (scale / (window.devicePixelRatio || 1)),
    };
  }

  function drawSky(brightness, time) {
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, PALETTE.skyTop);
    gradient.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const star of stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(time * star.speed + star.phase);
      ctx.globalAlpha = (0.25 + 0.6 * twinkle) * brightness;
      ctx.fillStyle = PALETTE.star;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawMoon(brightness) {
    const { centreX, centreY } = RING;
    const glow = ctx.createRadialGradient(centreX, centreY, 10, centreX, centreY, 260);
    glow.addColorStop(0, PALETTE.moonGlow);
    glow.addColorStop(1, 'rgba(232, 217, 168, 0)');
    ctx.globalAlpha = 0.16 * brightness;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(centreX, centreY, 260, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.9 * brightness + 0.1;
    ctx.fillStyle = PALETTE.moon;
    ctx.beginPath();
    ctx.arc(centreX, centreY, 118, 0, Math.PI * 2);
    ctx.fill();
    // The moon's quiet face: two sleepy craters, nothing more.
    ctx.globalAlpha = 0.12 * brightness;
    ctx.fillStyle = '#8a7f5e';
    ctx.beginPath();
    ctx.arc(centreX - 34, centreY - 22, 16, 0, Math.PI * 2);
    ctx.arc(centreX + 28, centreY + 30, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drawRing(puzzle, brightness, time) {
    const { centreX, centreY, radius } = RING;
    ctx.save();
    ctx.globalAlpha = 0.85 * brightness + 0.15;
    ctx.strokeStyle = PALETTE.ring;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(centreX, centreY, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.35 * brightness;
    ctx.beginPath();
    ctx.arc(centreX, centreY, radius - 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // The hollows: soft circles in each petal's colour, glowing once a petal rests in them.
    for (const petal of puzzle.petals) {
      const angle = hollowAngle(puzzle, petal);
      const x = centreX + Math.cos(angle) * radius;
      const y = centreY + Math.sin(angle) * radius;
      const colour = PALETTE.petal[petal.index];
      if (petal.settled) {
        drawPetalFlower(ctx, x, y, 24, colour, 0.95);
      } else {
        ctx.save();
        ctx.globalAlpha = (inGate(puzzle, petal) ? 0.95 : 0.5) * brightness + 0.1;
        ctx.strokeStyle = colour;
        ctx.lineWidth = inGate(puzzle, petal) ? 3 : 2;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.arc(x, y, 22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // The gate: a warm arc at the bottom of the ring, breathing gently.
    const pulse = 0.65 + 0.35 * Math.sin(time * 1.2);
    ctx.save();
    ctx.globalAlpha = (0.5 + 0.45 * pulse) * brightness + 0.1;
    ctx.strokeStyle = PALETTE.gate;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(centreX, centreY, radius, GATE.angle - GATE.halfWidth, GATE.angle + GATE.halfWidth);
    ctx.stroke();
    ctx.restore();
  }

  function drawPetals(puzzle, brightness, time) {
    const { centreX, centreY, petalOrbit } = RING;
    for (const petal of puzzle.petals) {
      if (petal.settled) continue;
      const bob = Math.sin(time * 0.5 + petal.index * 1.7) * 6;
      const x = centreX + Math.cos(petal.orbit) * petalOrbit;
      const y = centreY + Math.sin(petal.orbit) * petalOrbit + bob;
      drawPetalFlower(ctx, x, y, 20, PALETTE.petal[petal.index], 0.9 * brightness + 0.1);
    }
  }

  /** A soft dark halo behind text, so drifting petals never sit on top of words. */
  function drawScrim(cx, cy, rx, ry, strength) {
    const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx);
    halo.addColorStop(0, `rgba(8, 10, 26, ${strength})`);
    halo.addColorStop(1, 'rgba(8, 10, 26, 0)');
    ctx.save();
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawText(text, x, y, size, colour, alpha, weight) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = colour;
    ctx.font = `${weight || 400} ${size}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawDots(resting, total) {
    const spacing = 26;
    const startX = FIELD.width / 2 - ((total - 1) * spacing) / 2;
    for (let index = 0; index < total; index += 1) {
      ctx.save();
      ctx.globalAlpha = index < resting ? 0.95 : 0.3;
      ctx.fillStyle = index < resting ? PALETTE.petal[index] : PALETTE.muted;
      ctx.beginPath();
      ctx.arc(startX + index * spacing, FIELD.height - 34, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  /** Paint one frame of `screen` over `puzzle`. */
  function draw(puzzle, screen, time, cue) {
    resize();
    const dim = dimLevel(puzzle);
    const brightness = 1 - dim;
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);

    drawSky(brightness, time);
    if (screen === SCREEN_BREATH || screen === SCREEN_DONE) {
      // The breathing cue is the darkest scene of all: the sky alone, nearly asleep.
      ctx.fillStyle = PALETTE.dim;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.globalAlpha = 1;
    } else {
      drawMoon(brightness);
      drawRing(puzzle, brightness, time);
      drawPetals(puzzle, brightness, time);
    }

    // The dimming: a slow veil over the scene, never a sudden blackout.
    if (dim > 0 && screen !== SCREEN_BREATH && screen !== SCREEN_DONE) {
      ctx.fillStyle = PALETTE.dim;
      ctx.globalAlpha = dim * 0.85;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.globalAlpha = 1;
    }

    if (screen === SCREEN_TITLE) {
      drawScrim(FIELD.width / 2, 140, 340, 85, 0.7);
      drawText('Lullock', FIELD.width / 2, 118, 64, PALETTE.text, 0.95, 300);
      drawText('a bedtime puzzle that dims you to sleep', FIELD.width / 2, 164, 22, PALETTE.muted, 0.9);
      drawScrim(FIELD.width / 2, 643, 440, 55, 0.7);
      drawText('Turn the ring with ← → or a drag. Tap a petal to bring it to the glow,', FIELD.width / 2, 610, 20, PALETTE.text, 0.85);
      drawText('then press Space — or tap the glow — to settle it. No hurry, no score.', FIELD.width / 2, 638, 20, PALETTE.text, 0.85);
      drawText('press Space or click to begin', FIELD.width / 2, 676, 18, PALETTE.muted, 0.9);
    } else if (screen === SCREEN_PLAY) {
      drawScrim(FIELD.width / 2, 62, 310, 55, 0.7);
      drawText('Lullock', FIELD.width / 2, 46, 24, PALETTE.text, 0.55, 300);
      drawText('settle each petal at the glow', FIELD.width / 2, 78, 17, PALETTE.muted, 0.75);
      drawText('settle here', RING.centreX, RING.centreY + RING.radius + 34, 16, PALETTE.gate, 0.8);
      drawDots(settledCount(puzzle), puzzle.petals.length);
    } else if (screen === SCREEN_PAUSED) {
      drawText('paused', FIELD.width / 2, 300, 44, PALETTE.text, 0.9, 300);
      drawText('press P to drift on', FIELD.width / 2, 352, 20, PALETTE.muted, 0.9);
    } else if (screen === SCREEN_BREATH && cue) {
      const radius = 60 + breathRadius(cue) * 130;
      const glow = ctx.createRadialGradient(FIELD.width / 2, FIELD.height / 2, 10, FIELD.width / 2, FIELD.height / 2, radius + 60);
      glow.addColorStop(0, 'rgba(242, 212, 146, 0.28)');
      glow.addColorStop(1, 'rgba(242, 212, 146, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(FIELD.width / 2, FIELD.height / 2, radius + 60, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.ringSettled;
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(FIELD.width / 2, FIELD.height / 2, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      drawText(breathWords(cue), FIELD.width / 2, FIELD.height / 2, 34, PALETTE.text, 0.95, 300);
      drawText(`breath ${Math.min(cue.breath + 1, BREATH.breaths)} of ${BREATH.breaths}`, FIELD.width / 2, FIELD.height / 2 + 170, 18, PALETTE.muted, 0.85);
      drawText('the ring is full · let the night take it from here', FIELD.width / 2, 96, 20, PALETTE.muted, 0.8);
    } else if (screen === SCREEN_DONE) {
      drawText('goodnight', FIELD.width / 2, 320, 64, PALETTE.text, 0.95, 300);
      drawText('the ring is full, the room is quiet', FIELD.width / 2, 380, 22, PALETTE.muted, 0.9);
      drawText('press Space to begin again', FIELD.width / 2, 430, 18, PALETTE.muted, 0.85);
    }
  }

  window.addEventListener('resize', resize);
  resize();
  return { draw, resize, toField };
}
