// Frostfair sound engine: Web Audio API (no external audio library required).
// Browsers require a user gesture before audio can play; the first interaction unlocks it.
let audioContext = null;
let soundEnabled = true;
let musicEnabled = false;
let musicTimer = null;
let musicIndex = 0;

function getFrostAudioContext() {
  if (!audioContext) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    audioContext = new AudioContextClass();
  }
  if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
  return audioContext;
}
window.getFrostAudioContext = getFrostAudioContext;

function tone(frequency, duration = 0.1, volume = 0.18, type = 'sine') {
  const ctx = getFrostAudioContext();
  if (!ctx || !frequency) return;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start(now);
  oscillator.stop(now + duration + 0.02);
}

const SFX = {
  point: () => { tone(880, .07, .16); setTimeout(() => tone(1320, .08, .13), 55); },
  hit: () => { tone(180, .11, .2, 'triangle'); setTimeout(() => tone(120, .1, .15, 'triangle'), 45); },
  over: () => { [523, 392, 262].forEach((n, i) => setTimeout(() => tone(n, .2, .17), i * 145)); },
  win: () => { [523, 659, 784, 1047, 1319].forEach((n, i) => setTimeout(() => tone(n, .16, .16), i * 95)); },
  flap: () => tone(440, .075, .12, 'triangle')
};
function sfx(name) {
  if (soundEnabled && SFX[name]) SFX[name]();
}

// Jingle Bells melody (public domain), played with a soft synthesized bell tone.
const E = 659, G = 784, C = 523, D = 587, F = 698;
const melody = [E,E,E,0,E,E,E,0,E,G,C,D,E,0,0,0,F,F,F,F,F,E,E,E,E,D,D,E,D,0,G,0];
function stopMusic() {
  musicEnabled = false;
  if (musicTimer) clearInterval(musicTimer);
  musicTimer = null;
}
function startMusic() {
  const ctx = getFrostAudioContext();
  if (!ctx) return;
  stopMusic();
  musicEnabled = true;
  musicIndex = 0;
  const playNext = () => {
    if (!musicEnabled) return;
    const note = melody[musicIndex];
    if (note) tone(note, .19, .075, 'sine');
    musicIndex = (musicIndex + 1) % melody.length;
  };
  playNext();
  musicTimer = setInterval(playNext, 240);
}

addEventListener('pointerdown', getFrostAudioContext, { once: true });
addEventListener('keydown', getFrostAudioContext, { once: true });
addEventListener('DOMContentLoaded', () => {
  const soundButton = document.getElementById('sound');
  const musicButton = document.getElementById('music');
  if (soundButton) soundButton.onclick = () => {
    soundEnabled = !soundEnabled;
    soundButton.textContent = soundEnabled ? 'Sound on' : 'Sound off';
  };
  if (musicButton) musicButton.onclick = () => {
    if (musicEnabled) stopMusic(); else startMusic();
    musicButton.textContent = musicEnabled ? 'Music on' : 'Music off';
  };
});

// Visitor counts: put your GoatCounter site name here if desired.
const GOATCOUNTER = '';
if (GOATCOUNTER) {
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://gc.zgo.at/count.js';
  script.dataset.goatcounter = `https://${GOATCOUNTER}.goatcounter.com/count`;
  document.head.append(script);
}
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
