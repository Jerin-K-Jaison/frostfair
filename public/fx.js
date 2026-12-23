// Sounds are synthesised here, so there are no audio files to license
function wav(notes, len, vol = .35) {
  const rate = 11025, n = Math.floor(rate*len), total = n*notes.length, b = new Uint8Array(44 + total);
  const view = new DataView(b.buffer), str = (o, s) => [...s].forEach((ch, i) => b[o+i] = ch.charCodeAt(0));
  str(0,'RIFF'); view.setUint32(4, 36+total, true); str(8,'WAVEfmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate, true); view.setUint16(32, 1, true); view.setUint16(34, 8, true); str(36,'data'); view.setUint32(40, total, true);
  notes.forEach((f, j) => { for (let i = 0; i < n; i++) b[44+j*n+i] = 128 + 127*vol*Math.sin(2*Math.PI*f*i/rate)*Math.min(1, i/60)*(1 - i/n); });
  let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i+8192));
  return 'data:audio/wav;base64,' + btoa(s);
}
const make = (notes, len, more) => new Howl({ src: [wav(notes, len)], format: ['wav'], ...more });
const SFX = { point: make([880,1320], .06), hit: make([180,120], .1), over: make([523,392,262], .16), win: make([523,659,784,1047,1319], .11), flap: make([440], .07, { volume: .4 }) };
// Jingle Bells (1857, public domain). 0 is a rest
const E = 659, G = 784, C = 523, D = 587, F = 698;
const tune = make([E,E,E,0,E,E,E,0,E,G,C,D,E,0,0,0,F,F,F,F,F,E,E,E,E,D,D,E,D,0,G,0], .24, { loop: true, volume: .25 });
let sound = true;
const sfx = name => sound && SFX[name].play();
addEventListener('DOMContentLoaded', () => {
  const s = document.getElementById('sound'), m = document.getElementById('music');
  s.onclick = () => { sound = !sound; s.textContent = sound ? 'Sound on' : 'Sound off'; };
  m.onclick = () => { const on = tune.playing(); on ? tune.stop() : tune.play(); m.textContent = on ? 'Music off' : 'Music on'; };
});
// Visitor counts: put your GoatCounter code here, e.g. 'frostfair'
const GOATCOUNTER = '';
if (GOATCOUNTER) { const t = document.createElement('script'); t.async = true; t.src = 'https://gc.zgo.at/count.js'; t.dataset.goatcounter = `https://${GOATCOUNTER}.goatcounter.com/count`; document.head.append(t); }
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
