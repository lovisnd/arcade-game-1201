// All sound is synthesized with WebAudio: no audio files, no network.
// A short blip whose pitch climbs with the combo, a noise burst for mines,
// a filtered whoosh for the dash, chimes for waves, and a quiet bass pulse
// that keeps time under the action.
export function createAudio() {
  let context = null;
  let master = null;
  let musicTimer = null;
  let muted = false;
  let musicStep = 0;

  // The first user gesture unlocks audio; until then every call is a no-op.
  function ensure() {
    if (context) {
      if (context.state === 'suspended') void context.resume();
      return true;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone({ frequency, endFrequency, duration, type = 'sine', volume = 0.2, when = 0 }) {
    if (!context || muted) return;
    const start = context.currentTime + when;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (endFrequency !== undefined) oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.05);
  }

  function noise({ duration, volume = 0.3, lowpass = 1200, when = 0 }) {
    if (!context || muted) return;
    const start = context.currentTime + when;
    const length = Math.max(1, Math.floor(context.sampleRate * duration));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter).connect(gain).connect(master);
    source.start(start);
  }

  // A two-note bass pulse on a four-step loop, quiet enough to sit under play.
  const BASS_LINE = [55, 0, 65.41, 49];
  function startMusic() {
    if (!context || musicTimer !== null) return;
    musicTimer = window.setInterval(() => {
      if (muted) return;
      const note = BASS_LINE[musicStep % BASS_LINE.length];
      musicStep += 1;
      if (note > 0) tone({ frequency: note, duration: 0.34, type: 'triangle', volume: 0.1 });
      if (musicStep % 8 === 0) tone({ frequency: 440, duration: 0.1, type: 'sine', volume: 0.03 });
    }, 240);
  }

  return {
    unlock() {
      if (ensure()) startMusic();
    },
    /** Stop the music loop and close the context (page teardown / tests). */
    stop() {
      if (musicTimer !== null) {
        window.clearInterval(musicTimer);
        musicTimer = null;
      }
      if (context) {
        void context.close();
        context = null;
        master = null;
      }
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    /** Catch blip: pitch climbs with the combo so a hot streak sounds hot. */
    catch(combo) {
      const base = 520 * Math.pow(1.03, Math.min(combo, 32));
      tone({ frequency: base, endFrequency: base * 1.6, duration: 0.12, type: 'sine', volume: 0.22 });
      tone({ frequency: base * 2, duration: 0.07, type: 'triangle', volume: 0.08 });
    },
    golden() {
      tone({ frequency: 880, endFrequency: 1760, duration: 0.22, type: 'sine', volume: 0.24 });
      tone({ frequency: 1320, duration: 0.18, type: 'triangle', volume: 0.12, when: 0.05 });
    },
    mine() {
      noise({ duration: 0.45, volume: 0.4, lowpass: 900 });
      tone({ frequency: 160, endFrequency: 40, duration: 0.4, type: 'sawtooth', volume: 0.22 });
    },
    nearMiss() {
      tone({ frequency: 1200, endFrequency: 900, duration: 0.08, type: 'square', volume: 0.06 });
    },
    dash() {
      noise({ duration: 0.18, volume: 0.16, lowpass: 3200 });
    },
    pickup() {
      tone({ frequency: 660, duration: 0.1, type: 'sine', volume: 0.18 });
      tone({ frequency: 990, duration: 0.14, type: 'sine', volume: 0.18, when: 0.08 });
    },
    wave() {
      tone({ frequency: 523.25, duration: 0.14, type: 'triangle', volume: 0.16 });
      tone({ frequency: 783.99, duration: 0.2, type: 'triangle', volume: 0.16, when: 0.12 });
    },
    gameOver() {
      tone({ frequency: 392, duration: 0.3, type: 'triangle', volume: 0.2 });
      tone({ frequency: 311.13, duration: 0.3, type: 'triangle', volume: 0.2, when: 0.28 });
      tone({ frequency: 233.08, duration: 0.6, type: 'triangle', volume: 0.2, when: 0.56 });
    },
  };
}
