export type FocusNoiseMode = "brown" | "white" | "pink";

export interface FocusAudioSnapshot {
  isPlaying: boolean;
  mode: FocusNoiseMode;
  volume: number; // 0..1
  supported: boolean;
}

const listeners = new Set<() => void>();

let audioCtx: AudioContext | null = null;
let sourceNode: AudioBufferSourceNode | null = null;
let filterNode: BiquadFilterNode | null = null;
let gainNode: GainNode | null = null;

let state: FocusAudioSnapshot = {
  isPlaying: false,
  mode: "brown",
  volume: 0.35,
  supported: true,
};

function notify() {
  for (const listener of listeners) {
    listener();
  }
}

function getAudioContextConstructor():
  | (new () => AudioContext)
  | null {
  if (typeof window === "undefined") return null;
  if (typeof AudioContext !== "undefined") {
    return AudioContext;
  }
  const win = window as Window & {
    webkitAudioContext?: new () => AudioContext;
  };
  return win.webkitAudioContext ?? null;
}

function buildNoiseBuffer(
  ctx: AudioContext,
  mode: FocusNoiseMode
): AudioBuffer {
  const durationSec = 3;
  const sampleRate = ctx.sampleRate;
  const length = sampleRate * durationSec;
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);

  if (mode === "white") {
    // Low-amplitude uniform noise with gentle peak limiting
    for (let i = 0; i < length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * 0.25;
    }
    return buffer;
  }

  if (mode === "pink") {
    // Paul Kellet's recursive filter approximates a 1/f noise spectrum.
    let b0=0, b1=0, b2=0, b3=0, b4=0, b5=0, b6=0;
    for (let i=0; i<length; i++) {
      const white=Math.random()*2-1;
      b0=0.99886*b0+white*0.0555179; b1=0.99332*b1+white*0.0750759;
      b2=0.969*b2+white*0.153852; b3=0.8665*b3+white*0.3104856;
      b4=0.55*b4+white*0.5329522; b5=-0.7616*b5-white*0.016898;
      data[i]=(b0+b1+b2+b3+b4+b5+b6+white*0.5362)*0.055;
      b6=white*0.115926;
    }
    return buffer;
  }

  // Brown (Brownian / Red) noise via leaky integration
  let lastOut = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    lastOut = (lastOut + 0.02 * white) / 1.02;
    data[i] = lastOut * 2.6;
  }

  // Cross-fade ends over 512 samples so loop boundary is seamless and click-free
  const fadeSamples = Math.min(512, Math.floor(length / 8));
  for (let i = 0; i < fadeSamples; i += 1) {
    const t = i / fadeSamples;
    const head = data[i];
    const tail = data[length - fadeSamples + i];
    data[i] = head * t + tail * (1 - t);
    data[length - fadeSamples + i] = tail * t + head * (1 - t);
  }

  return buffer;
}

function teardownNodes() {
  if (sourceNode) {
    try {
      sourceNode.stop();
    } catch {
      // Ignore if already stopped
    }
    sourceNode.disconnect();
    sourceNode = null;
  }
  if (filterNode) {
    filterNode.disconnect();
    filterNode = null;
  }
  if (gainNode) {
    gainNode.disconnect();
    gainNode = null;
  }
}

function startSynthesis(mode: FocusNoiseMode, volume: number): boolean {
  const Ctor = getAudioContextConstructor();
  if (!Ctor) {
    state = { ...state, isPlaying: false, supported: false };
    notify();
    return false;
  }

  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume();
  }

  teardownNodes();

  const src = audioCtx.createBufferSource();
  src.buffer = buildNoiseBuffer(audioCtx, mode);
  src.loop = true;

  const filter = audioCtx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = mode === "brown" ? 480 : 5200;
  filter.Q.value = 0.707;

  const gain = audioCtx.createGain();
  const now = audioCtx.currentTime;
  const targetGain = Math.max(0, Math.min(1, volume)) * 0.45;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(targetGain, now + 0.14);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);
  src.start();

  sourceNode = src;
  filterNode = filter;
  gainNode = gain;
  return true;
}

export function subscribeFocusAudio(callback: () => void): () => void {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

export function getFocusAudioSnapshot(): FocusAudioSnapshot {
  return state;
}

const SERVER_SNAPSHOT: FocusAudioSnapshot = {
  isPlaying: false,
  mode: "brown",
  volume: 0.35,
  supported: true,
};

export function getFocusAudioServerSnapshot(): FocusAudioSnapshot {
  return SERVER_SNAPSHOT;
}

export function toggleFocusAudio(): void {
  if (state.isPlaying) {
    if (audioCtx && gainNode) {
      const now = audioCtx.currentTime;
      gainNode.gain.setValueAtTime(gainNode.gain.value, now);
      gainNode.gain.linearRampToValueAtTime(0.0001, now + 0.08);
      window.setTimeout(() => {
        if (!state.isPlaying) {
          teardownNodes();
        }
      }, 95);
    } else {
      teardownNodes();
    }
    state = { ...state, isPlaying: false };
    notify();
    return;
  }

  const started = startSynthesis(state.mode, state.volume);
  state = { ...state, isPlaying: started };
  notify();
}

export function setFocusAudioMode(mode: FocusNoiseMode): void {
  if (state.mode === mode) return;
  state = { ...state, mode };
  if (state.isPlaying) {
    startSynthesis(mode, state.volume);
  }
  notify();
}

export function setFocusAudioVolume(volume: number): void {
  const clamped = Math.max(0, Math.min(1, volume));
  state = { ...state, volume: clamped };
  if (audioCtx && gainNode && state.isPlaying) {
    gainNode.gain.setTargetAtTime(clamped * 0.45, audioCtx.currentTime, 0.03);
  }
  notify();
}
