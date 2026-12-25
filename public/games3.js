// UNO and Score Hero against the computer, plus Rare Guess.
(() => {
const row = c => { const d = c.el('div', ''); d.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:10px 0'; return d; };

GAMES.push(
game('uno', 'heart', 'UNO', 'Match colour or symbol. Empty your hand before the three computer players. W changes colour.', c => {
  const COL = { R: '#c8283c', Y: '#b88a12', G: '#1f8a5b', B: '#2563a8', W: '#222a3d' }, NAMES = ['You', 'Holly', 'Frosty', 'Jingle'];
  const deck = () => shuffle([...'RYGB'].flatMap(k => ['0','1','2','3','4','5','6','7','8','9','1','2','3','4','5','6','7','8','9','Skip','+2'].map(v => ({ k, v }))).concat(Array.from({ length: 4 }, () => [{ k: 'W', v: 'W' }, { k: 'W', v: '+4' }]).flat()));
  let pile = deck(), turn = 0, lock = false, from = null;
  const draw = (p, n = 1) => { while (n--) { if (!pile.length) pile = deck(); hands[p].push(pile.pop()); } };
  const hands = [[], [], [], []]; hands.forEach((_, p) => draw(p, 7));
  let top; do { top = pile.pop(); if (top.k === 'W') pile.unshift(top); } while (top.k === 'W');
  let colour = top.k;
  const info = c.el('h2', ''), table = c.el('div', 'uno'), seats = [null, c.el('div', 'foe left', table), c.el('div', 'foe top', table), c.el('div', 'foe right', table)];
  const mid = c.el('div', 'row mid', table), hand = c.el('div', 'row mine', table), pick = c.el('div', 'row', c.root), take = c.el('button', '', c.root, 'Draw a card');
  const fits = x => x.k === 'W' || x.k === colour || x.v === top.v;
  const face = (x, parent, fn) => { const b = c.el('button', '', parent, x.v); b.style.cssText = `background:${COL[x.k]};border-radius:10px;width:58px;height:86px;padding:0;border:2px solid #fff`; b.onclick = fn; return b; };
  const show = msg => {
    info.textContent = msg; mid.replaceChildren(); hand.replaceChildren(); pick.replaceChildren();
    seats.forEach((s, p) => { if (!s) return; s.classList.toggle('turn', turn === p); s.replaceChildren(); c.el('div', '', s, `${NAMES[p]}: ${hands[p].length}`); hands[p].slice(0, 12).forEach(() => c.el('i', 'back-card', s)); });
    const card = face({ k: colour, v: top.v }, mid);
    if (from !== null) { const d = [[0, 180], [-220, 0], [0, -180], [220, 0]][from]; from = null; card.animate([{ translate: `${d[0]}px ${d[1]}px`, rotate: '220deg' }, { translate: '0 0', rotate: '0deg' }], 500); }
    hands[0].forEach((x, i) => { const b = face(x, hand, () => choose(i)); if (!fits(x)) b.style.opacity = .45; });
  };
  const advance = (steps, msg) => { turn = (turn + steps) % 4; lock = turn !== 0; show(msg || (turn ? `${NAMES[turn]} is thinking` : 'Your turn')); if (lock) c.later(1100, ai); };
  const choose = i => {
    if (lock || !fits(hands[0][i])) return;
    if (hands[0][i].k !== 'W') return play(i, hands[0][i].k);
    pick.replaceChildren(); [...'RYGB'].forEach(k => { const b = c.el('button', '', pick, { R: 'Red', Y: 'Yellow', G: 'Green', B: 'Blue' }[k]); b.style.background = COL[k]; b.onclick = () => play(i, k); });
  };
  const play = (i, k) => {
    const p = turn, x = hands[p].splice(i, 1)[0]; top = x; colour = k; from = p; sfx('flap');
    if (x.v === '+2') draw((p + 1) % 4, 2); if (x.v === '+4') draw((p + 1) % 4, 4);
    if (!hands[p].length) { lock = true; const others = hands.reduce((s, h) => s + h.length, 0), score = p ? Math.max(10, 200 - hands[0].length*10) : 500 + others*30; c.score(score); show(p ? `${NAMES[p]} wins` : 'You win'); return c.later(1500, () => c.over(score)); }
    advance(['Skip', '+2', '+4'].includes(x.v) ? 2 : 1);
  };
  const ai = () => {
    const h = hands[turn]; let i = h.findIndex(x => x.k !== 'W' && fits(x)); if (i < 0) i = h.findIndex(fits);
    if (i < 0) { draw(turn); if (!fits(h.at(-1))) return advance(1); i = h.length - 1; }
    const best = [...'RYGB'].sort((a, b) => h.filter(x => x.k === b).length - h.filter(x => x.k === a).length)[0];
    play(i, h[i].k === 'W' ? best : h[i].k);
  };
  take.onclick = () => {
    if (lock) return; draw(0); sfx('point');
    if (fits(hands[0].at(-1))) return show('You can play the new card');
    advance(1);
  };
  show('Your turn');
}),
game('rareguess', 'star', 'Rare Guess', 'Same 5 questions for everyone. The rarer your answer, the more points it earns.', c => {
  // Each question: common answers (10), less common (40), rare (100).
  const QS = [
    ['Name a fruit', 'apple banana mango orange grape', 'papaya pineapple guava watermelon kiwi strawberry pear cherry peach', 'cranberry gooseberry persimmon quince nectarine tangerine pomelo guanabana soursop longan jackfruit lychee fig date pomegranate sapota durian mulberry tamarind rambutan mangosteen gooseberry starfruit apricot plum coconut lemon lime blueberry raspberry blackberry avocado muskmelon passionfruit dragonfruit kumquat olive raisin prune cantaloupe honeydew currant boysenberry breadfruit loquat ackee jabuticaba feijoa salak langsat bael amla jujube sugarapple roseapple crabapple bilberry elderberry'],
    ['Name a country', 'india china usa america japan russia', 'france germany brazil canada italy spain england australia nepal egypt', 'uk unitedkingdom unitedstates newzealand southafrica southkorea northkorea saudiarabia afghanistan austria belgium chile colombia cuba denmark ethiopia finland ghana greece iceland ireland israel jamaica jordan laos latvia libya malta mongolia morocco myanmar oman peru portugal somalia sudan syria togo uganda ukraine uruguay yemen zambia bhutan fiji tuvalu nauru lesotho suriname eritrea djibouti comoros kiribati andorra pakistan bangladesh srilanka mexico argentina sweden norway poland turkey iran iraq qatar uae thailand vietnam indonesia malaysia singapore kenya nigeria albania algeria angola armenia azerbaijan bahamas bahrain barbados belarus belize benin bolivia bosnia botswana brunei bulgaria burundi cambodia cameroon chad croatia cyprus czechia ecuador estonia gabon gambia georgia grenada guatemala guinea guyana haiti honduras hungary kazakhstan kuwait kyrgyzstan lebanon liberia liechtenstein lithuania luxembourg madagascar malawi maldives mali mauritania mauritius moldova monaco montenegro mozambique namibia netherlands nicaragua niger panama paraguay philippines romania rwanda samoa senegal serbia seychelles singapore slovakia slovenia tajikistan tanzania tonga tunisia turkmenistan uzbekistan vanuatu venezuela zimbabwe'],
    ['Name an animal', 'dog cat lion tiger elephant', 'horse cow monkey giraffe zebra bear deer fox wolf rabbit fish bird', 'okapi pangolin axolotl lemur meerkat tapir wombat ocelot narwhal quokka armadillo platypus lynx ibex mongoose civet gecko iguana walrus manatee dugong jaguar leopard cheetah panda koala kangaroo camel goat sheep pig rat mouse hippo rhino crocodile snake frog turtle shark whale dolphin otter beaver squirrel hyena jackal bison yak moose aardvark alpaca anteater antelope badger baboon bat beetle bee ant butterfly caribou chameleon cheetah chimpanzee cobra cougar coyote crab crane crow donkey duck eagle eel elk falcon ferret flamingo gazelle gibbon gorilla hamster hawk hedgehog heron jellyfish lizard llama lobster mole moose moth newt octopus orangutan ostrich owl parrot peacock pelican penguin porcupine python raccoon raven salamander salmon scorpion seal skunk sloth snail spider squid stingray swan termite toad vulture weasel woodpecker'],
    ['Name something at a Christmas party', 'tree cake santa gift star', 'lights bells candle carols snowman stocking cookies balloons', 'mistletoe tinsel wreath eggnog nutmeg sleigh gingerbread ornament reindeer presents wine chocolate turkey pudding crackers music sweets sleigh snow hat bauble angel chimney fireplace mittens scarf punch cider cocoa fruitcake candycane nativity manger holly ivy pinecone ribbon wrapping card balloon dj dance games photos confetti sparklers'],
    ['Name a programming language', 'python java c javascript', 'c++ html php ruby swift kotlin sql go', 'typescript csharp css verilog rust haskell erlang cobol fortran lisp prolog julia elixir zig ada r scala perl dart matlab assembly clojure haxe nim crystal ocaml solidity julia pascal scratch fortran groovy objectivec visualbasic fsharp lua hack apex abap smalltalk racket scheme apl raku delphi tcl awk bash powershell vhdl verilog mojo carbon v d']
  ];
  const card = c.el('div', 'qcard'), dots = c.el('div', 'dots', card), q = c.el('h2', '', card), input = c.el('input', '', card);
  c.el('p', '', card, 'Common 10 · Uncommon 40 · Rare 100');
  const add = c.el('button', '', card, 'Submit answer'), skip = c.el('button', '', card, 'Skip'), out = c.el('h2', ''), log = c.el('div', 'row');
  let n = 0, score = 0, lock = false;
  input.placeholder = 'Think of a rare one'; input.autocomplete = 'off';
  const show = () => { q.textContent = QS[n][0]; dots.textContent = '●'.repeat(n + 1) + '○'.repeat(4 - n); input.value = ''; out.textContent = ''; lock = false; c.pop(card, true); input.focus(); };
  const next = () => ++n === QS.length ? c.over(score) : show();
  const submit = () => {
    const a = input.value.toLowerCase().replace(/[^a-z+]/g, ''); if (lock || !a) return;
    const forms = [a, a.replace(/s$/, ''), a.replace(/es$/, '')];
    const tier = [1, 2, 3].findIndex(t => forms.some(f => QS[n][t].split(' ').includes(f)));
    if (tier < 0) { out.textContent = 'Not on the list, try another'; return c.shake(); }
    lock = true; const points = [10, 40, 100][tier]; score += points; c.score(score); sfx('point');
    out.textContent = `${['Common', 'Uncommon', 'Rare'][tier]}! +${points}`; c.pop(out);
    c.el('span', 'chip', log, `${a} +${points}`); c.later(1200, next);
  };
  add.onclick = submit; input.onkeydown = e => { if (e.key === 'Enter') submit(); };
  skip.onclick = () => { if (!lock) next(); };
  show();
})
);
})();
// Upgraded Score Hero, plus Hammer Hit.
GAMES.push(
game('scorehero', 'snowball', 'Score Hero', 'First 5 turns: you kick, so tap where to shoot (100 per goal). Next 5: you are the keeper, so tap where to dive (150 per save).', c => {
  const info = c.el('h2', ''), pitch = c.el('div', 'pitch'), net = c.el('div', 'net', pitch), out = c.el('h2', '');
  const img = (k, w) => { const e = ART[k].cloneNode(); e.alt = ''; e.style.width = w + 'px'; pitch.append(e); return e; };
  const keeper = img('santa', 80), ball = img('snowball', 36);
  const at = (e, x, y, turn = 0, s = 1) => { e.style.left = `calc(${x}% - ${parseInt(e.style.width)/2}px)`; e.style.top = y + 'px'; e.style.transform = `rotate(${turn}deg) scale(${s})`; };
  const spot = i => [22 + (i % 3)*28, i < 3 ? 45 : 135];
  let shot = 0, score = 0, lock = false;
  const reset = () => { at(keeper, 50, 120); at(ball, 50, 285); info.textContent = shot < 5 ? `Your kick ${shot + 1}/5: tap where to shoot` : `Goalkeeping ${shot - 4}/5: tap where to dive`; out.textContent = ''; lock = false; };
  for (let i = 0; i < 6; i++) c.el('button', '', net).onclick = () => {
    if (lock) return; lock = true;
    const shooting = shot < 5, cpu = rnd(6), aim = shooting ? i : cpu, dive = shooting ? (Math.random() < .4 ? i : cpu) : i, saved = aim === dive;
    const [kx, ky] = spot(dive), [bx, by] = spot(aim); sfx('flap');
    at(keeper, kx, ky, ((dive % 3) - 1)*55);
    at(ball, bx, by + 15, 720, .8);
    c.later(450, () => {
      const good = shooting ? !saved : saved;
      if (saved) at(ball, bx + (bx < 50 ? -18 : 18), 250, -360);
      if (good) { score += shooting ? 100 : 150; c.score(score); sfx('win'); } else c.shake();
      out.textContent = saved ? (shooting ? 'Saved!' : 'What a save!') : 'Goal!'; c.pop(out);
    });
    c.later(1600, () => { if (++shot === 10) return c.over(score); reset(); });
  };
  reset();
}),
game('hammer', 'bell', 'Hammer Hit', 'Tap to swing when the marker is in the gold zone and smash the ice. 8 swings; combos score more.', c => {
  const k = c.canvas(), x = k.x;
  let t = 0, n = 0, score = 0, combo = 0, swing = -1, power = 0, quake = 0, bits = [], msg = 'Tap to swing', broken = false, cracked = 0;
  const hit = () => { if (swing >= 0 || n >= 8) return; power = 1 - Math.abs(Math.sin(t)); swing = 0; sfx('flap'); };
  c.on(k.cv, 'pointerdown', hit);
  c.on(window, 'keydown', e => { if (e.code === 'Space' && e.target.tagName !== 'INPUT') { e.preventDefault(); hit(); } });
  c.loop(() => {
    if (swing < 0) t += .035 + n*.007;
    else {
      swing++;
      if (swing === 22) {
        n++; quake = power*14; const perfect = power > .85; broken = power > .55; cracked = broken ? 0 : 1;
        combo = broken ? combo + 1 : 0; const pts = Math.round(power*100)*(perfect ? 2 : 1) + combo*20; score += pts; c.score(score);
        msg = `${perfect ? 'PERFECT' : broken ? 'SMASH' : 'Crack'} +${pts}`; sfx(broken ? 'point' : 'hit');
        for (let i = 0; i < power*40; i++) bits.push({ x: 180, y: 320, vx: (Math.random() - .5)*14, vy: -Math.random()*11, s: 3 + Math.random()*12, a: 0 });
      }
      if (swing > 80) { swing = -1; broken = false; cracked = 0; if (n === 8) c.over(score); }
    }
    x.save(); x.clearRect(0, 0, 360, 450); x.translate((Math.random() - .5)*quake, (Math.random() - .5)*quake); quake *= .88;
    k.rect('#0c1a38', 0, 0, 360, 450); k.rect('#dcefff', 0, 370, 360, 80);
    if (!broken) { k.rect('#8fd8f5', 130, 290, 100, 80); k.rect('#d8f6ff', 140, 298, 28, 16); }
    if (cracked) { x.strokeStyle = '#24506e'; x.lineWidth = 3; x.beginPath(); x.moveTo(180, 290); x.lineTo(165, 320); x.lineTo(195, 340); x.lineTo(175, 370); x.stroke(); }
    // Wind up, strike, then rest
    const angle = swing < 0 ? -.5 : swing < 14 ? -.5 - swing*.06 : swing < 22 ? -1.34 + (swing - 13)*.17 : .02;
    x.save(); x.translate(325, 265); x.rotate(angle); k.rect('#a66a3f', -145, -9, 160, 18); k.rect('#c8283c', -180, -42, 62, 84); k.rect('#ffcb52', -180, -8, 62, 16); x.restore();
    bits = bits.filter(b => b.y < 460); bits.forEach(b => { b.x += b.vx; b.y += b.vy; b.vy += .45; b.a += .2; x.save(); x.translate(b.x, b.y); x.rotate(b.a); k.rect('#bfeaff', -b.s/2, -b.s/2, b.s, b.s); x.restore(); });
    k.rect('#ffffff22', 30, 405, 300, 18); k.rect('#ffcb52', 30 + 150 - 22, 405, 44, 18); k.rect('#e34b5b', 30 + 150 + Math.sin(t)*150 - 4, 398, 8, 32);
    k.text(msg, 180, 60, 30); k.text(`Swings left: ${8 - n}`, 180, 100, 18);
    x.restore();
  });
})
);
