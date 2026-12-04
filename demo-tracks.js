"use strict";

const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
const DEMO_SAMPLE_RATE = 22050;

function makeNoiseBuffer(ctx) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function kick(ctx, out, t, gain = 0.9) {
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.frequency.setValueAtTime(160, t);
  osc.frequency.exponentialRampToValueAtTime(45, t + 0.12);
  env.gain.setValueAtTime(gain, t);
  env.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
  osc.connect(env).connect(out);
  osc.start(t);
  osc.stop(t + 0.3);
}

function hat(ctx, out, noise, t, gain = 0.12) {
  const src = ctx.createBufferSource();
  const hp = ctx.createBiquadFilter();
  const env = ctx.createGain();
  src.buffer = noise;
  hp.type = "highpass";
  hp.frequency.value = 7000;
  env.gain.setValueAtTime(gain, t);
  env.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
  src.connect(hp).connect(env).connect(out);
  src.start(t, Math.random() * 0.4, 0.06);
}

function snare(ctx, out, noise, t, gain = 0.35) {
  const src = ctx.createBufferSource();
  const bp = ctx.createBiquadFilter();
  const env = ctx.createGain();
  src.buffer = noise;
  bp.type = "bandpass";
  bp.frequency.value = 1800;
  bp.Q.value = 0.8;
  env.gain.setValueAtTime(gain, t);
  env.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
  src.connect(bp).connect(env).connect(out);
  src.start(t, Math.random() * 0.4, 0.2);
}

function note(ctx, out, t, freq, dur, type = "sine", gain = 0.2, attack = 0.01) {
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  env.gain.setValueAtTime(0.0001, t);
  env.gain.linearRampToValueAtTime(gain, t + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(env).connect(out);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function padChord(ctx, out, t, midis, dur, gain = 0.08) {
  for (const m of midis) {
    for (const detune of [-5, 5]) {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.value = midi(m);
      osc.detune.value = detune;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(gain, t + dur * 0.3);
      env.gain.setValueAtTime(gain, t + dur * 0.7);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(env).connect(out);
      osc.start(t);
      osc.stop(t + dur + 0.1);
    }
  }
}

function buildSynthwave(ctx, out, noise) {
  const beat = 60 / 100;
  const seconds = ctx.length / ctx.sampleRate;
  for (let bar = 0; bar * 4 * beat + 4 * beat <= seconds; bar++) {
    const t0 = bar * 4 * beat;
    kick(ctx, out, t0);
    kick(ctx, out, t0 + 2 * beat);
    snare(ctx, out, noise, t0 + beat, 0.3);
    snare(ctx, out, noise, t0 + 3 * beat, 0.3);
    for (let i = 0; i < 8; i++) hat(ctx, out, noise, t0 + i * beat * 0.5, i % 2 ? 0.05 : 0.1);
    const bassLine = [45, 45, 52, 45, 48, 45, 52, 50];
    bassLine.forEach((m, i) =>
      note(ctx, out, t0 + i * beat * 0.5, midi(m), 0.24, "sawtooth", 0.14)
    );
    const arp = [69, 72, 76, 79];
    for (let i = 0; i < 16; i++) {
      note(ctx, out, t0 + i * beat * 0.25, midi(arp[i % 4]), 0.12, "square", 0.06);
    }
  }
}

function buildTechno(ctx, out, noise) {
  const beat = 60 / 128;
  const seconds = ctx.length / ctx.sampleRate;
  for (let bar = 0; bar * 4 * beat + 4 * beat <= seconds; bar++) {
    const t0 = bar * 4 * beat;
    for (let b = 0; b < 4; b++) kick(ctx, out, t0 + b * beat, 0.95);
    for (let b = 0; b < 4; b++) hat(ctx, out, noise, t0 + b * beat + beat / 2, 0.16);
    for (let i = 0; i < 8; i++) {
      note(ctx, out, t0 + i * beat * 0.5, midi(33), 0.1, "sawtooth", i % 4 === 0 ? 0.2 : 0.12);
    }
    if (bar % 2 === 1) padChord(ctx, out, t0, [57, 60, 64], beat * 1.5, 0.05);
  }
}

function buildLoFi(ctx, out, noise) {
  const beat = 60 / 84;
  const seconds = ctx.length / ctx.sampleRate;
  const chords = [
    [57, 60, 64, 67],
    [53, 57, 60, 65],
    [55, 59, 62, 67],
    [53, 57, 60, 64],
  ];
  const melody = [
    { t: 1.25, m: 76 },
    { t: 3.5, m: 74 },
    { t: 7.0, m: 79 },
    { t: 9.75, m: 76 },
    { t: 12.5, m: 72 },
  ];
  for (let bar = 0; bar * 4 * beat + 4 * beat <= seconds; bar++) {
    const t0 = bar * 4 * beat;
    padChord(ctx, out, t0, chords[bar % chords.length], 4 * beat * 0.95, 0.07);
    kick(ctx, out, t0, 0.55);
    kick(ctx, out, t0 + 2.5 * beat, 0.4);
    snare(ctx, out, noise, t0 + beat, 0.18);
    snare(ctx, out, noise, t0 + 3 * beat, 0.18);
    for (let i = 0; i < 8; i++) hat(ctx, out, noise, t0 + i * beat * 0.5, 0.05);
  }
  for (let t = 0.3; t < seconds; t += 0.12 + Math.random() * 0.3) {
    hat(ctx, out, noise, t, 0.015);
  }
  for (const { t, m } of melody) note(ctx, out, t, midi(m), 1.2, "sine", 0.09, 0.08);
}

function buildAmbient(ctx, out, noise) {
  padChord(ctx, out, 0, [48, 55, 64, 71], 8, 0.06);
  padChord(ctx, out, 8, [45, 52, 60, 67], 8, 0.06);
  note(ctx, out, 3.5, midi(76), 2, "sine", 0.08, 0.4);
  note(ctx, out, 7, midi(74), 2, "sine", 0.07, 0.4);
  note(ctx, out, 11, midi(79), 2, "sine", 0.07, 0.5);
  note(ctx, out, 14, midi(72), 1.6, "sine", 0.06, 0.4);
  hat(ctx, out, noise, 4, 0.03);
  hat(ctx, out, noise, 12, 0.03);
}

const DEMO_DEFS = [
  {
    title: "Neonblick",
    artist: "Demo-Artist · Die Automaten",
    genre: "Synthwave",
    style: "Retrowave",
    charakter: ["dunkel", "treibend", "nostalgisch"],
    bpm: 100,
    tonart: "a-Moll",
    notes: "Demo-Loop zum Ausprobieren von Vorschau und Download.",
    daysAgo: 2,
    seconds: 16,
    build: buildSynthwave,
  },
  {
    title: "Schnellstraßenfieber",
    artist: "Demo-Artist · Kosmoswerk",
    genre: "Techno",
    style: "Driving Techno",
    charakter: ["energetisch", "treibend", "dunkel"],
    bpm: 128,
    tonart: "a-Moll",
    notes: "Vier-An-Die-Boden-Loop mit Stabs.",
    daysAgo: 5,
    seconds: 14,
    build: buildTechno,
  },
  {
    title: "Herbstsonne",
    artist: "Demo-Artist · MC Hallensprecher",
    genre: "Lo-Fi",
    style: "Boom Bap",
    charakter: ["entspannt", "warm", "melancholisch"],
    bpm: 84,
    tonart: "F-Dur",
    notes: "Lo-Fi-Beat mit Vinyl-Knistern.",
    daysAgo: 8,
    seconds: 14,
    build: buildLoFi,
  },
  {
    title: "Morgentau",
    artist: "Demo-Artist · Elis Wandsbek",
    genre: "Ambient",
    style: "Atmospheric",
    charakter: ["traumig", "entspannt", "hell"],
    bpm: 70,
    tonart: "C-Dur",
    notes: "Langsam geschwungene Pads, gut zum Overtaken.",
    daysAgo: 12,
    seconds: 16,
    build: buildAmbient,
  },
];

function renderDemo(def) {
  const length = Math.ceil(DEMO_SAMPLE_RATE * def.seconds);
  const ctx = new OfflineAudioContext(1, length, DEMO_SAMPLE_RATE);
  const master = ctx.createGain();
  master.gain.value = 0.85;
  master.connect(ctx.destination);
  const noise = makeNoiseBuffer(ctx);
  def.build(ctx, master, noise);
  return ctx.startRendering();
}

function audioBufferToWav(buffer) {
  const numCh = buffer.numberOfChannels;
  const dataSize = buffer.length * numCh * 2;
  const ab = new ArrayBuffer(44 + dataSize);
  const view = new DataView(ab);
  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numCh, true);
  view.setUint32(24, buffer.sampleRate, true);
  view.setUint32(28, buffer.sampleRate * numCh * 2, true);
  view.setUint16(32, numCh * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);
  const channels = [];
  for (let c = 0; c < numCh; c++) channels.push(buffer.getChannelData(c));
  let offset = 44;
  for (let i = 0; i < buffer.length; i++) {
    for (let c = 0; c < numCh; c++) {
      const s = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([ab], { type: "audio/wav" });
}

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function createDemoTracks() {
  const now = Date.now();
  const tracks = [];
  for (const def of DEMO_DEFS) {
    const buffer = await renderDemo(def);
    const blob = audioBufferToWav(buffer);
    tracks.push({
      id: crypto.randomUUID(),
      title: def.title,
      artist: def.artist,
      notes: def.notes,
      tags: {
        genre: def.genre,
        style: def.style,
        charakter: def.charakter,
        bpm: def.bpm,
        tonart: def.tonart,
      },
      audio: {
        blob,
        name: `${slugify(def.title)}.wav`,
        type: "audio/wav",
        size: blob.size,
      },
      cover: null,
      uploadedAt: now - def.daysAgo * 86400000,
      demo: true,
    });
  }
  return tracks;
}
