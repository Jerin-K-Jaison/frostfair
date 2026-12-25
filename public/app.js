const $ = id => document.getElementById(id);
let current, cleanup = [];
// A private key for this browser, so nobody else can post scores under your name.
let token = localStorage.getItem('token');
if (!token) { token = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2); localStorage.setItem('token', token); }
$('name').value = localStorage.getItem('name') || '';
// Size the name field to its actual text so the complete greeting stays centred as one unit.
function fitPlayerNameField() {
  const input = $('name');
  if (!input) return;
  const style = getComputedStyle(input);
  const canvas = fitPlayerNameField.canvas || (fitPlayerNameField.canvas = document.createElement('canvas'));
  const context = canvas.getContext('2d');
  context.font = style.font;
  const text = input.value || input.placeholder || 'your name';
  const measured = Math.ceil(context.measureText(text).width + 3);
  const max = Math.max(36, window.innerWidth - 145);
  input.style.width = `${Math.min(measured, max)}px`;
}
fitPlayerNameField();
$('name').addEventListener('input', fitPlayerNameField);
window.addEventListener('resize', fitPlayerNameField);
let nameIsValid = false;
async function claimPlayerName(showPrompt = true) {
  const name = $('name').value.trim();
  if (!name) { nameIsValid = false; return false; }
  try {
    const response = await fetch('/api/names', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, token }) });
    const data = await response.json();
    if (!response.ok) {
      nameIsValid = false;
      if (response.status === 409) { localStorage.removeItem('name'); $('name').value = ''; fitPlayerNameField(); }
      if (showPrompt) {
        alert(data.error || 'That name is unavailable. Please choose another.');
        $('name').focus();
      }
      return false;
    }
    nameIsValid = true;
    localStorage.setItem('name', name);
    $('name').setAttribute('aria-invalid', 'false');
    return true;
  } catch {
    nameIsValid = false;
    if (showPrompt) alert('Could not verify your name right now. Please try again.');
    return false;
  }
}
$('name').addEventListener('blur', () => claimPlayerName(true));
$('name').addEventListener('change', () => { nameIsValid = false; });
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
for (let i = 0; i < (still ? 0 : 20); i++) {
  const f = document.createElement('span'), z = 2 + Math.random()*5;
  f.style.cssText = `left:${Math.random()*100}%;width:${z}px;height:${z}px;animation-duration:${18+Math.random()*10}s;animation-delay:-${Math.random()*18}s`;
  $('snow').append(f);
}
const intro = $('intro'), endIntro = () => intro.classList.add('gone');
intro.onclick = endIntro;
// Show the intro on each fresh page load. Reduced-motion users still see the Santa artwork statically.
setTimeout(endIntro, 3600);
function stop() { cleanup.forEach(f => f()); cleanup = []; }
// Keep the actual playable area fully visible and centred after each game renders.
function centrePlayableArea() {
  const target = $('play');
  if (!target || $('game').hidden) return;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      const rect = target.getBoundingClientRect();
      const top = window.scrollY + rect.top + rect.height / 2 - window.innerHeight / 2;
      window.scrollTo({ top: Math.max(0, top), behavior: still ? 'auto' : 'smooth' });
    });
  });
}
function line(left, right) {
  const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('b');
  a.textContent = left; b.textContent = right; li.append(a, b); return li;
}

// Reveal home-page highlights as they enter the viewport while scrolling.
let revealObserver;
function refreshScrollReveals() {
  if (revealObserver) revealObserver.disconnect();
  const targets = [
    ...document.querySelectorAll('#home > h2, #home > p, #podium .place, #champs li')
  ];
  if (still || !('IntersectionObserver' in window)) {
    targets.forEach(el => el.classList.add('is-visible'));
    return;
  }
  revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -45px 0px' });
  targets.forEach((el, index) => {
    el.classList.add('scroll-reveal');
    el.classList.remove('is-visible');
    el.style.setProperty('--reveal-delay', `${Math.min(index % 8, 7) * 65}ms`);
    revealObserver.observe(el);
  });
}
async function gameScores(gameId) {
  const response = await fetch('/api/scores/' + encodeURIComponent(gameId), { cache: 'no-store', signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error(`scores/${gameId} returned ${response.status}`);
  const rows = await response.json();
  if (!Array.isArray(rows)) throw new Error(`Invalid leaderboard response for ${gameId}`);
  // Only accept rows explicitly tagged for this game. This prevents a stale or
  // incorrectly routed API response from showing another game's leaderboard.
  return rows.filter(row => row && row.game === gameId);
}
async function boards() {
  const game = GAMES.find(g => g.id === location.hash.slice(1));
  const request = async endpoint => {
    const response = await fetch('/api/' + endpoint, { cache: 'no-store', signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error(`${endpoint} returned ${response.status}`);
    return response.json();
  };

  // A game page displays ONLY that game's leaderboard. Aggregate points and
  // cross-game champions belong exclusively to the home page.
  if (game) {
    try {
      const rows = await gameScores(game.id);
      if (location.hash.slice(1) !== game.id) return;
      const scores = Array.isArray(rows) ? rows : [];
      $('chase').textContent = scores[0]
        ? `Score to beat: ${scores[0].score} by ${scores[0].name}`
        : 'No leader yet. Claim first place.';
      $('board').replaceChildren(...(scores.length
        ? scores.map((row, index) => line(`${index + 1}. ${row.name}`, row.score))
        : [line('No scores yet. Be the first!', '')]));
    } catch (error) {
      $('chase').textContent = 'Scores are temporarily unavailable.';
      $('board').replaceChildren(line("Could not load this game scores. Please refresh.", ''));
      console.error(`Leaderboard for ${game.id} could not load:`, error);
    }
    return;
  }

  // Home page only: overall points across games and each game's champion.
  const [champsResult, podiumResult] = await Promise.allSettled([
    request('champions'),
    request('podium')
  ]);
  if (location.hash) return;

  if (podiumResult.status === 'fulfilled') {
    showPodium(podiumResult.value);
  } else {
    showPodium([]);
    console.error('Overall podium could not load:', podiumResult.reason);
  }

  if (champsResult.status === 'fulfilled' && champsResult.value && typeof champsResult.value === 'object') {
    const champs = champsResult.value;
    $('champs').replaceChildren(...GAMES.map(g => line(`${g.name}: ${champs[g.id]?.name || 'open'}`, champs[g.id]?.score || '')));
  } else {
    $('champs').replaceChildren(line('Game champions are temporarily unavailable.', ''));
    console.error('Game champions could not load:', champsResult.reason);
  }
  refreshScrollReveals();
}

let shown = '';
function showPodium(list) {
  const entries = Array.isArray(list) ? list : [];
  const signature = JSON.stringify(entries);
  if (signature === shown) return;
  shown = signature;

  // Render every podium position explicitly: second, first, third.
  // This keeps the silver and gold places visible even with only 1–2 players.
  const positions = [
    { rank: 2, label: '2nd' },
    { rank: 1, label: '1st' },
    { rank: 3, label: '3rd' }
  ];
  const podium = $('podium');
  podium.replaceChildren(...positions.map(({ rank, label }) => {
    const player = entries[rank - 1];
    const col = document.createElement('div');
    col.className = `place p${rank}`;
    col.setAttribute('aria-label', `${label} place: ${player?.name || 'Open'}`);
    for (const [tag, value] of [
      ['strong', player?.name || 'Open'],
      ['span', player ? `${player.points} points` : 'Claim it'],
      ['b', label]
    ]) {
      const element = document.createElement(tag);
      element.textContent = value;
      col.append(element);
    }
    return col;
  }));

  if (!still) {
    podium.querySelectorAll('.place').forEach((item, index) => {
      item.animate([
        { opacity: 0, transform: 'translateY(34px) scale(.96)' },
        { opacity: 1, transform: 'translateY(0) scale(1)' }
      ], { duration: 650, delay: index * 110, easing: 'cubic-bezier(.2,.75,.25,1)', fill: 'both' });
    });
  }
}
function route() {
  stop(); const g = GAMES.find(x => x.id === location.hash.slice(1));
  current = g || GAMES[0]; $('home').hidden = !!g; $('game').hidden = !g;
  $('play').replaceChildren(); $('score').textContent = $('msg').textContent = ''; $('end').hidden = true; $('start').hidden = false;
  document.body.classList.toggle('playing', !!g); $('meter').style.width = '0';
  if (g) {
    $('title').textContent = g.name; $('help').textContent = g.help; $('start').textContent = 'Start game';
    const idle = document.createElement('div'), img = ART[g.icon].cloneNode(), t = document.createElement('p');
    idle.className = 'idle'; img.alt = ''; t.textContent = 'Press Start when you are ready'; idle.append(img, t); $('play').append(idle);
    idle.onpointermove = e => { const r = idle.getBoundingClientRect(); img.style.translate = `${(e.clientX - r.left - r.width/2)/8}px ${(e.clientY - r.top - r.height/2)/8}px`; };
  }
  $('best').textContent = g ? 'Your best on this device: ' + (localStorage.getItem('best-' + g.id) || 0) : '';
  if (!still && window.gsap) gsap.from(g ? '#game' : '#home', { opacity: 0, y: 30, duration: .5, clearProps: 'all' });
  window.goatcounter?.count?.({ path: location.pathname + location.hash });
  // Clear the previous page's scores so they never appear under another game.
  if (g) { $('chase').textContent = 'Loading scores...'; $('board').replaceChildren(line('Loading scores...', '')); }
  else if (!$('champs').children.length) $('champs').replaceChildren(line('Loading champions...', ''));
  scrollTo(0, 0); boards();
}
function start() {
  stop(); $('end').hidden = true; $('play').replaceChildren(); $('msg').textContent = ''; $('score').textContent = 0; $('start').textContent = 'Restart';
  $('start').blur();
  // Keep the active game and its controls in the visual centre when a run begins.
  centrePlayableArea();
  const g = current; let done = false;
  const c = {
    root: $('play'),
    score: n => {
      const gain = n - (+$('score').textContent || 0); $('score').textContent = n; c.pop($('score'));
      if (typeof n !== 'number') return;
      const lead = +document.querySelector('#board li b')?.textContent || 0;
      $('meter').style.width = lead ? Math.min(100, n / lead * 100) + '%' : '0';
      if (gain > 0 && !still) { const f = c.el('em', 'float', $('stage'), '+' + gain); f.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-60px) scale(1.4)' }], 800).onfinish = () => f.remove(); }
    },
    pop(e, flip) { if (!still) e.animate(flip ? [{ transform: 'rotateY(90deg)' }, { transform: 'none' }] : [{ transform: 'scale(.6)' }, { transform: 'scale(1.15)' }, { transform: 'none' }], 280); },
    shake() { sfx('hit'); if (!still) $('play').animate([0,-9,9,-6,6,0].map(x => ({ transform: `translateX(${x}px)` })), 320); },
    paint(e, key) { e.dataset.art = key || ''; e.style.backgroundImage = key ? `url("${ART[key].src}")` : ''; },
    spark(x, y) {
      sfx('point');
      const cv = $('play').querySelector('canvas'); if (!cv || still) return;
      const k = cv.clientWidth / 360;
      for (let i = 0; i < 10; i++) {
        const d = c.el('i', 'spark'), ang = i * .628;
        d.style.left = cv.offsetLeft + x*k + 'px'; d.style.top = cv.offsetTop + y*k + 'px';
        d.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.cos(ang)*45}px,${Math.sin(ang)*45}px) scale(0)`, opacity: 0 }], 550).onfinish = () => d.remove();
      }
    },
    loop(step) {
      let id, last = performance.now(), acc = 0, alive = true;
      const frame = now => { acc += Math.min(now - last, 100); last = now; while (alive && acc >= 1000/60) { step(); acc -= 1000/60; } if (alive) id = requestAnimationFrame(frame); };
      id = requestAnimationFrame(frame); cleanup.push(() => { alive = false; cancelAnimationFrame(id); });
    },
    on(target, type, fn) { target.addEventListener(type, fn); cleanup.push(() => target.removeEventListener(type, fn)); },
    every(ms, fn) { const t = setInterval(fn, ms); cleanup.push(() => clearInterval(t)); },
    later(ms, fn) { const t = setTimeout(fn, ms); cleanup.push(() => clearTimeout(t)); },
    el(tag, cls, parent = $('play'), text = '') { const e = document.createElement(tag); e.className = cls; e.textContent = text; parent.append(e); return e; },
    canvas() {
      const cv = c.el('canvas', ''); cv.width = 720; cv.height = 900;
      const x = cv.getContext('2d'); x.scale(2, 2);
      const text = (s, px, py, size = 28, tilt = 0) => { if (ART[s]) { const w = size*1.25; x.save(); x.translate(px, py); x.rotate(tilt); x.drawImage(ART[s], -w/2, -w/2, w, w); x.restore(); return; } x.font = size + 'px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(s, px, py); };
      const rect = (col, a, b, w, h) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
      const pos = e => (e.clientX - cv.getBoundingClientRect().left) * 360 / cv.clientWidth;
      return { cv, x, text, rect, pos, clear: () => x.clearRect(0, 0, 360, 450) };
    },
    dirs(fn) {
      const map = { ArrowLeft: [-1,0], ArrowRight: [1,0], ArrowUp: [0,-1], ArrowDown: [0,1] };
      c.on(window, 'keydown', e => { if (map[e.key] && e.target.tagName !== 'INPUT') { e.preventDefault(); fn(...map[e.key]); } });
      let s; c.on($('play'), 'pointerdown', e => s = [e.clientX, e.clientY]);
      c.on($('play'), 'pointerup', e => { if (!s) return; const x = e.clientX - s[0], y = e.clientY - s[1]; if (Math.max(Math.abs(x), Math.abs(y)) > 20) Math.abs(x) > Math.abs(y) ? fn(Math.sign(x), 0) : fn(0, Math.sign(y)); });
    },
    async over(n) {
      if (done) return; done = true; stop(); sfx('over');
      if (n > +(localStorage.getItem('best-' + g.id) || 0)) localStorage.setItem('best-' + g.id, n); $('best').textContent = 'Your best on this device: ' + (localStorage.getItem('best-' + g.id) || 0); c.shake(); $('end').hidden = false; $('start').hidden = true; c.pop($('end'));
      const name = $('name').value.trim();
      $('msg').textContent = `Game over. You scored ${n}. `;
      if (!name) { $('msg').textContent += 'Add your name before the next round to join the board.'; return; }
      if (n < 1) return;
      try {
        if (!(await claimPlayerName(true))) { $('msg').textContent += 'Choose an available player name to save your score.'; return; }
        const top = (await gameScores(g.id))[0]?.score || 0;
        const r = await fetch('/api/scores', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ game: g.id, name, score: n, token }) });
        if (!r.ok) throw 0;
        $('msg').textContent += 'Score saved!'; await boards();
        const first = $('board').querySelector('li')?.textContent;
        if (n > top && first === `1. ${name}${n}` && !still && window.confetti) { confetti({ particleCount: 180, spread: 90, origin: { y: .65 } }); sfx('win'); }
      } catch { $('msg').textContent += 'Score could not be saved.'; }
    }
  };
  const count = c.el('div', 'count');
  $('meter').style.width = '0';
  ['3', '2', '1', 'Go!'].forEach((t, i) => c.later(i * 550, () => { count.textContent = t; c.pop(count); sfx('point'); }));
  c.later(2100, () => { count.remove(); g.run(c); centrePlayableArea(); setTimeout(centrePlayableArea, 120); });
}
$('start').onclick = $('again').onclick = start;
let resizeTimer;
addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(centrePlayableArea, 180); });
// Mix every game together on each visit; no category or newly-added game is pinned.
const mixedGames = [...GAMES];
for (let i = mixedGames.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1));
  [mixedGames[i], mixedGames[j]] = [mixedGames[j], mixedGames[i]];
}
mixedGames.forEach((g, i) => {
  const card = document.createElement('a'), img = ART[g.icon].cloneNode(), h = document.createElement('h3'), p = document.createElement('p');
  card.href = '#' + g.id; card.style.setProperty('--i', i); img.alt = ''; h.textContent = g.name; p.textContent = g.help;
  card.append(img, h, p); $('menu').append(card);
});
addEventListener('hashchange', route); route();
// Skip background tabs to save server and database usage.
setInterval(() => { if (!document.hidden) boards(); }, 20000);
