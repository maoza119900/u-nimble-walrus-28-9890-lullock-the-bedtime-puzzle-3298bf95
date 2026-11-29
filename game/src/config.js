// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

export const RING = {
  /** Centre of the moon-ring, and the radius the eight hollows sit on. */
  centreX: 640,
  centreY: 350,
  radius: 185,
  /** Radius the drifting petals orbit on, outside the ring. */
  petalOrbit: 292,
  /** The ring turns on its own at this gentle pace (radians a second). */
  drift: 0.085,
  /** Extra turn while a key is held, and the fastest the ring eases toward a tap. */
  turnSpeed: 0.55,
  easeSpeed: 0.5,
};

/** Eight petals, one per hollow; each colour belongs to one petal and its hollow. */
export const PETALS = 8;

/** The settling gate sits at the bottom of the ring; a hollow inside it can be settled. */
export const GATE = {
  /** Straight down, in canvas angles (y grows downward). */
  angle: Math.PI / 2,
  /** Half-width of the gate, in radians. */
  halfWidth: 0.16,
};

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** How far the scene dims and the hum quiets once every petal is resting. */
export const DIM = { light: 0.62, sound: 0.7 };

/** The closing breathing cue: four slow breaths, in then out. */
export const BREATH = {
  breaths: 4,
  inSeconds: 5,
  outSeconds: 6,
  /** A short still pause between out and the next in. */
  restSeconds: 1,
};

export const PALETTE = {
  skyTop: '#1d2340',
  skyBottom: '#0d1024',
  star: '#dfe6ff',
  moon: '#f4ead2',
  moonGlow: '#e8d9a8',
  ring: '#8f97c4',
  ringSettled: '#f2d492',
  gate: '#ffd98a',
  petal: ['#f2c9a0', '#e8b4c8', '#b7c9f2', '#a8d8c0', '#e6c98f', '#c9b3e8', '#f0a8a0', '#9fc4e8'],
  text: '#e9e6f5',
  muted: '#9aa1c2',
  dim: '#05060f',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
