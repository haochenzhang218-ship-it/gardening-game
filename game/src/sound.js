// Tiny synthesized sound effects (WebAudio, no audio files): a pop for planting,
// a splash for watering, a chime for harvesting, a clink for coins.
// Everything is guarded: with no user gesture yet, or no AudioContext, it stays silent.

export function makeSound() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (muted) return null;
    try {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') void ctx.resume();
      return ctx;
    } catch {
      return null;
    }
  }

  function tone(freq, dur, type, gainValue, slideTo) {
    const ac = ensure();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
      gain.gain.setValueAtTime(gainValue, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + dur);
    } catch {
      // sound is garnish; never let it break the game
    }
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    click() { tone(660, 0.06, 'sine', 0.08); },
    plant() { tone(300, 0.12, 'sine', 0.12, 520); },
    water() { tone(900, 0.18, 'sine', 0.05, 300); tone(1200, 0.12, 'sine', 0.03, 500); },
    harvest() { tone(523, 0.1, 'sine', 0.1); setTimeout(() => tone(784, 0.14, 'sine', 0.1), 70); },
    coin() { tone(988, 0.08, 'sine', 0.09); setTimeout(() => tone(1319, 0.12, 'sine', 0.09), 60); },
    day() { tone(392, 0.12, 'triangle', 0.08); setTimeout(() => tone(523, 0.16, 'triangle', 0.08), 90); },
    error() { tone(180, 0.12, 'sawtooth', 0.05, 120); },
  };
}
