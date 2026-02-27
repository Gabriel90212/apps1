const DRUMS = ["Kick", "Snare", "HiHat", "Tom", "Crash"];
const STEPS = 16;

const drumSynths = {
  Kick: new Tone.MembraneSynth({ pitchDecay: 0.05, octaves: 8, oscillator: { type: "sine" } }).toDestination(),
  Snare: new Tone.NoiseSynth({ noise: { type: "white" }, envelope: { attack: 0.001, decay: 0.15, sustain: 0 } }).toDestination(),
  HiHat: new Tone.MetalSynth({ frequency: 250, envelope: { attack: 0.001, decay: 0.08, release: 0.01 }, harmonicity: 5.1, modulationIndex: 32 }).toDestination(),
  Tom: new Tone.MembraneSynth({ pitchDecay: 0.02, octaves: 4, oscillator: { type: "triangle" } }).toDestination(),
  Crash: new Tone.MetalSynth({ frequency: 320, envelope: { attack: 0.001, decay: 0.7, release: 0.1 }, harmonicity: 6.2, modulationIndex: 64 }).toDestination(),
};

const state = Object.fromEntries(DRUMS.map((d) => [d, Array(STEPS).fill(false)]));
state.Kick[0] = state.Kick[4] = state.Kick[8] = state.Kick[12] = true;
state.Snare[4] = state.Snare[12] = true;
state.HiHat = Array(STEPS).fill(true);

const sequencer = document.getElementById("sequencer");
DRUMS.forEach((drum) => {
  const row = document.createElement("div");
  row.className = "seq-row";
  const label = document.createElement("div");
  label.className = "seq-label";
  label.textContent = drum;
  row.appendChild(label);
  for (let i = 0; i < STEPS; i++) {
    const step = document.createElement("button");
    step.className = `step ${state[drum][i] ? "active" : ""}`;
    step.dataset.drum = drum;
    step.dataset.step = i;
    step.onclick = () => {
      state[drum][i] = !state[drum][i];
      step.classList.toggle("active", state[drum][i]);
    };
    row.appendChild(step);
  }
  sequencer.appendChild(row);
});

Tone.Transport.bpm.value = 120;
let currentStep = 0;
Tone.Transport.scheduleRepeat((time) => {
  DRUMS.forEach((drum) => {
    if (state[drum][currentStep]) {
      if (drum === "Snare") drumSynths[drum].triggerAttackRelease("16n", time);
      else if (drum === "HiHat" || drum === "Crash") drumSynths[drum].triggerAttackRelease("16n", time, 0.35);
      else if (drum === "Tom") drumSynths[drum].triggerAttackRelease("C2", "16n", time, 0.65);
      else drumSynths[drum].triggerAttackRelease("C1", "16n", time, 0.95);
    }
  });

  document.querySelectorAll(".step.playing").forEach((el) => el.classList.remove("playing"));
  document.querySelectorAll(`.step[data-step='${currentStep}']`).forEach((el) => el.classList.add("playing"));
  currentStep = (currentStep + 1) % STEPS;
}, "16n");

const bpmSlider = document.getElementById("bpm");
const bpmValue = document.getElementById("bpmValue");
bpmSlider.oninput = () => {
  const bpm = Number(bpmSlider.value);
  Tone.Transport.bpm.rampTo(bpm, 0.1);
  bpmValue.textContent = bpm;
};

document.getElementById("startTransport").onclick = async () => {
  await Tone.start();
  Tone.Transport.start();
};
document.getElementById("stopTransport").onclick = () => Tone.Transport.stop();

const guitar = new Tone.PolySynth(Tone.Synth, {
  oscillator: { type: "fatsawtooth" },
  envelope: { attack: 0.005, decay: 0.2, sustain: 0.3, release: 0.7 },
}).toDestination();
const bass = new Tone.MonoSynth({
  oscillator: { type: "square" },
  filter: { Q: 2, type: "lowpass", rolloff: -24 },
  envelope: { attack: 0.01, decay: 0.2, sustain: 0.4, release: 0.8 },
}).toDestination();
const lead = new Tone.Synth({ oscillator: { type: "triangle8" } }).toDestination();
const xylo = new Tone.MetalSynth({
  envelope: { attack: 0.001, decay: 1.2, release: 0.5 },
  harmonicity: 8,
  resonance: 700,
  modulationIndex: 20,
}).toDestination();

const rockPatterns = [
  { name: "Power Chord Guitar", play: () => guitar.triggerAttackRelease(["E3", "B3", "E4"], "1n") },
  { name: "Driving Bass", play: () => ["E1", "E1", "G1", "A1"].forEach((n, i) => bass.triggerAttackRelease(n, "8n", `+${i * 0.2}`)) },
  { name: "Lead Lick", play: () => ["E4", "G4", "A4", "B4", "A4", "G4", "E4"].forEach((n, i) => lead.triggerAttackRelease(n, "16n", `+${i * 0.12}`)) },
];

const rockButtons = document.getElementById("rockButtons");
rockPatterns.forEach((item) => {
  const btn = document.createElement("button");
  btn.textContent = item.name;
  btn.onclick = async () => {
    await Tone.start();
    item.play();
  };
  rockButtons.appendChild(btn);
});

const xylophone = document.getElementById("xylophone");
const xyNotes = ["C4", "D4", "E4", "F4", "G4", "A4", "B4", "C5"];
xyNotes.forEach((note, i) => {
  const key = document.createElement("button");
  key.className = "xy-key";
  key.textContent = note;
  key.style.background = `hsl(${i * 35} 75% 55%)`;
  key.onclick = async () => {
    await Tone.start();
    xylo.frequency.setValueAtTime(Tone.Frequency(note).toFrequency() * 2, Tone.now());
    xylo.triggerAttackRelease("8n");
  };
  xylophone.appendChild(key);
});

let sentimentPipeline;
const textStatus = document.getElementById("textAiStatus");

async function loadTextAI() {
  if (sentimentPipeline) return sentimentPipeline;
  textStatus.textContent = "Loading free AI model (sentiment)...";
  const { pipeline } = await import("https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2");
  sentimentPipeline = await pipeline("sentiment-analysis", "Xenova/distilbert-base-uncased-finetuned-sst-2-english");
  textStatus.textContent = "Text AI ready.";
  return sentimentPipeline;
}

function instrumentFromText(prompt) {
  const p = prompt.toLowerCase();
  if (p.includes("xylophone") || p.includes("bell")) return "xylophone";
  if (p.includes("bass") || p.includes("low")) return "bass";
  if (p.includes("lead") || p.includes("solo")) return "lead";
  return "guitar";
}

document.getElementById("loadAiText").onclick = loadTextAI;
document.getElementById("generateFromText").onclick = async () => {
  await Tone.start();
  const prompt = document.getElementById("textPrompt").value.trim();
  if (!prompt) return;

  const model = await loadTextAI();
  const result = await model(prompt);
  const mood = result[0].label;
  const energy = result[0].score;
  const instrument = instrumentFromText(prompt);

  textStatus.textContent = `AI interpreted mood=${mood}, energy=${energy.toFixed(2)}, instrument=${instrument}`;

  const upbeat = mood === "POSITIVE";
  const root = upbeat ? "E" : "D";
  const octave = instrument === "bass" ? 2 : 4;
  const notes = upbeat
    ? [`${root}${octave}`, `${root}#${octave}`, `G${octave}`, `A${octave}`, `B${octave}`]
    : [`${root}${octave}`, `F${octave}`, `G${octave}`, `A${octave - 1}`, `C${octave}`];

  notes.forEach((note, i) => {
    const when = `+${i * (0.15 + (1 - energy) * 0.2)}`;
    if (instrument === "xylophone") {
      xylo.frequency.setValueAtTime(Tone.Frequency(note).toFrequency() * 2, Tone.now() + i * 0.14);
      xylo.triggerAttackRelease("8n", when);
    } else if (instrument === "bass") {
      bass.triggerAttackRelease(note, "8n", when, 0.9);
    } else if (instrument === "lead") {
      lead.triggerAttackRelease(note, "16n", when, 0.8);
    } else {
      guitar.triggerAttackRelease([note, Tone.Frequency(note).transpose(7).toNote()], "8n", when, 0.75);
    }
  });
};

let recognizer;
const voiceStatus = document.getElementById("voiceAiStatus");

async function loadVoiceAI() {
  if (recognizer) return recognizer;
  voiceStatus.textContent = "Loading speech command AI model...";
  recognizer = speechCommands.create("BROWSER_FFT");
  await recognizer.ensureModelLoaded();
  voiceStatus.textContent = "Voice AI ready.";
  return recognizer;
}

document.getElementById("loadVoiceAi").onclick = loadVoiceAI;

document.getElementById("startListening").onclick = async () => {
  await Tone.start();
  const rec = await loadVoiceAI();
  const noteMap = {
    up: "C4",
    down: "A3",
    left: "E4",
    right: "G4",
    yes: "C5",
    no: "F3",
    go: "B4",
    stop: "D3",
  };

  rec.listen(
    ({ scores }) => {
      const words = rec.wordLabels();
      let best = { word: "", score: 0 };
      scores.forEach((score, i) => {
        const word = words[i];
        if (noteMap[word] && score > best.score) best = { word, score };
      });
      if (best.score > 0.65) {
        const note = noteMap[best.word];
        const synth = ["up", "yes", "go"].includes(best.word) ? lead : ["down", "no", "stop"].includes(best.word) ? bass : guitar;
        synth.triggerAttackRelease(note, "8n");
        voiceStatus.textContent = `Heard: ${best.word} (${best.score.toFixed(2)}) -> ${note}`;
      }
    },
    { includeSpectrogram: false, probabilityThreshold: 0.5, overlapFactor: 0.5 }
  );
  voiceStatus.textContent = "Listening... speak command words.";
};

document.getElementById("stopListening").onclick = () => {
  if (recognizer) recognizer.stopListening();
  voiceStatus.textContent = "Stopped listening.";
};
