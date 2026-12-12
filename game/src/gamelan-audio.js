// Synthesized gamelan-ish audio: pentatonic metallophone tones, no audio files.
const PELOG_SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

export function createGamelanAudio() {
  let context = null;
  let muted = false;
  let stepCount = 0;

  function ensureContext() {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return context;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
    return context;
  }

  function strike(frequency, seconds = 0.55, gainPeak = 0.16, delay = 0) {
    const ctx = ensureContext();
    if (!ctx || muted) return;
    const startAt = ctx.currentTime + delay;
    for (const [ratio, level] of [[1, 1], [2.76, 0.32], [5.4, 0.1]]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = frequency * ratio;
      gain.gain.setValueAtTime(0, startAt);
      gain.gain.linearRampToValueAtTime(gainPeak * level, startAt + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + seconds);
      osc.connect(gain).connect(ctx.destination);
      osc.start(startAt);
      osc.stop(startAt + seconds + 0.05);
    }
  }

  function noiseBurst(seconds = 0.18, gainPeak = 0.12) {
    const ctx = ensureContext();
    if (!ctx || muted) return;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    const gain = ctx.createGain();
    gain.gain.value = gainPeak;
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start();
  }

  return {
    unlock() { ensureContext(); },
    setMuted(value) { muted = value; },
    isMuted() { return muted; },
    play(eventType) {
      if (muted) return;
      switch (eventType) {
        case 'step':
          stepCount++;
          if (stepCount % 4 === 0) strike(PELOG_SCALE[stepCount % 4] / 2, 0.22, 0.035);
          break;
        case 'lantern': strike(PELOG_SCALE[4 + (stepCount % 3)], 0.7, 0.15); break;
        case 'key': [0, 2, 4].forEach((n, i) => strike(PELOG_SCALE[n + 2], 0.8, 0.16, i * 0.09)); break;
        case 'oil': strike(PELOG_SCALE[2], 0.5, 0.12); break;
        case 'charge': strike(PELOG_SCALE[5], 0.45, 0.12); break;
        case 'compass': [4, 5, 6].forEach((n, i) => strike(PELOG_SCALE[n], 0.6, 0.11, i * 0.07)); break;
        case 'flare': noiseBurst(0.3, 0.08); strike(PELOG_SCALE[3], 0.7, 0.1); break;
        case 'keris': strike(1567.98, 0.35, 0.1); noiseBurst(0.12, 0.06); break;
        case 'thread': strike(PELOG_SCALE[7], 0.5, 0.12); strike(PELOG_SCALE[3], 0.5, 0.1, 0.08); break;
        case 'gamelan': [0, 1, 2, 3, 4, 3, 2, 4].forEach((n, i) => strike(PELOG_SCALE[n], 0.75, 0.14, i * 0.11)); break;
        case 'trap': noiseBurst(0.16, 0.14); strike(130.81, 0.4, 0.14); break;
        case 'portal': [7, 5, 3, 5].forEach((n, i) => strike(PELOG_SCALE[n], 0.55, 0.11, i * 0.06)); break;
        case 'caught': strike(98, 0.9, 0.2); noiseBurst(0.35, 0.16); break;
        case 'checkpoint': [2, 4].forEach((n, i) => strike(PELOG_SCALE[n], 0.7, 0.13, i * 0.1)); break;
        case 'locked': strike(174.61, 0.35, 0.12); break;
        case 'denied': strike(146.83, 0.25, 0.09); break;
        case 'gate': strike(196, 0.3, 0.05); break;
        case 'victory': [0, 2, 4, 5, 7, 5, 7].forEach((n, i) => strike(PELOG_SCALE[n], 1.1, 0.16, i * 0.13)); break;
        default: break;
      }
    },
  };
}
