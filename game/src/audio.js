// The sound of Lullock, all synthesised live with WebAudio: a soft low pad that hums
// underneath everything, a gentle chime when a petal settles, and a slow swell that rides
// each breath. Nothing is a file, so the game needs no network and no audio assets. The
// volume follows the dim level: as petals rest, the hum gets quieter, never louder, and
// never stops suddenly. Audio starts only after a user gesture, as browsers require; a
// page with no gesture simply stays silent.

export function createLullaby() {
  let context = null;
  let master = null;
  let padGain = null;
  let started = false;

  /** Build the context and start the pad. Call from a user gesture. */
  function ensureStarted() {
    if (started) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.0;
      master.connect(context.destination);

      // Two low sines a fifth apart, through a low-pass filter: a warm, slow hum.
      padGain = context.createGain();
      padGain.gain.value = 0.5;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      filter.connect(padGain);
      padGain.connect(master);
      for (const [frequency, gain] of [[110, 0.5], [164.81, 0.3], [220, 0.16]]) {
        const voice = context.createOscillator();
        voice.type = 'sine';
        voice.frequency.value = frequency;
        const voiceGain = context.createGain();
        voiceGain.gain.value = gain;
        voice.connect(voiceGain);
        voiceGain.connect(filter);
        voice.start();
      }
      // A slow swell, one rise and fall every sixteen seconds, so the hum breathes.
      const lfo = context.createOscillator();
      lfo.frequency.value = 1 / 16;
      const lfoGain = context.createGain();
      lfoGain.gain.value = 0.18;
      lfo.connect(lfoGain);
      lfoGain.connect(padGain.gain);
      lfo.start();

      started = true;
      return true;
    } catch {
      return false;
    }
  }

  /** Fade the whole hum toward `level` (0 silent, 1 full) over about two seconds. */
  function setLevel(level) {
    if (!started || !context || !master) return;
    const target = Math.max(0, Math.min(1, level)) * 0.16;
    master.gain.cancelScheduledValues(context.currentTime);
    master.gain.setTargetAtTime(target, context.currentTime, 0.8);
  }

  /** One soft chime, a high sine that fades away over two seconds. */
  function chime() {
    if (!started || !context || !master) return;
    try {
      const voice = context.createOscillator();
      voice.type = 'sine';
      voice.frequency.value = 660;
      const voiceGain = context.createGain();
      const now = context.currentTime;
      voiceGain.gain.setValueAtTime(0.0, now);
      voiceGain.gain.linearRampToValueAtTime(0.22, now + 0.02);
      voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);
      voice.connect(voiceGain);
      voiceGain.connect(master);
      voice.start(now);
      voice.stop(now + 2.4);
      // A quiet fifth above it, a breath later.
      const echo = context.createOscillator();
      echo.type = 'sine';
      echo.frequency.value = 990;
      const echoGain = context.createGain();
      echoGain.gain.setValueAtTime(0.0, now + 0.25);
      echoGain.gain.linearRampToValueAtTime(0.08, now + 0.28);
      echoGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.0);
      echo.connect(echoGain);
      echoGain.connect(master);
      echo.start(now + 0.25);
      echo.stop(now + 2.2);
    } catch {
      // Sound is garnish: a failure here never stops the game.
    }
  }

  /** A low, slow swell that follows one breath in or out. */
  function breathSwell(rising) {
    if (!started || !context || !master) return;
    try {
      const voice = context.createOscillator();
      voice.type = 'sine';
      voice.frequency.value = rising ? 196 : 164.81;
      const voiceGain = context.createGain();
      const now = context.currentTime;
      const length = rising ? 5 : 6;
      voiceGain.gain.setValueAtTime(0.0, now);
      voiceGain.gain.linearRampToValueAtTime(0.05, now + length * 0.6);
      voiceGain.gain.linearRampToValueAtTime(0.0, now + length);
      voice.connect(voiceGain);
      voiceGain.connect(master);
      voice.start(now);
      voice.stop(now + length + 0.1);
    } catch {
      // Sound is garnish: a failure here never stops the game.
    }
  }

  return { ensureStarted, setLevel, chime, breathSwell };
}
