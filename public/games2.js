// Extra games. They use the same helpers (sounds, effects, leaderboard) as games.js.
(() => {
const board = (c, cols) => { const g = c.el('div', 'grid'); g.style.gridTemplateColumns = `repeat(${cols},1fr)`; g.style.gap = cols > 5 ? '4px' : '8px'; return g; };
const cells = (c, g, n, fn) => Array.from({ length: n }, (_, i) => { const b = c.el('button', '', g); b.type = 'button'; b.style.aspectRatio = '1'; b.style.padding = 0; b.onclick = () => fn(i); return b; });
// Returns the winning mark's line test for a board of width w
const wins = (a, w, h, k, m) => a.some((v, i) => v === m && [[1,0],[0,1],[1,1],[-1,1]].some(([dx, dy]) => {
  for (let s = 1; s < k; s++) { const x = i % w + dx*s, y = Math.floor(i / w) + dy*s; if (x < 0 || x >= w || y >= h || a[y*w+x] !== m) return false; }
  return true;
}));
const tryMove = (a, i, m, fn) => { a[i] = m; const r = fn(); a[i] = ''; return r; };

GAMES.push(
game('tictactoe', 'candy', 'Tic Tac Toe', 'Play 5 rounds as ✕ against the computer. A win is 100 points, a draw 40.', c => {
  const info = c.el('p', '', c.root, 'Round 1 of 5'), g = board(c, 3);
  let a, round = 1, score = 0, lock = false;
  const squares = cells(c, g, 9, i => {
    if (lock || a[i]) return;
    put(i, '✕'); if (end('✕')) return;
    lock = true; c.later(350, () => {
      const free = a.map((v, j) => v ? -1 : j).filter(j => j >= 0);
      const find = m => free.find(j => tryMove(a, j, m, () => wins(a, 3, 3, 3, m)));
      const smart = Math.random() < .8 ? find('◯') ?? find('✕') ?? (a[4] ? undefined : 4) : undefined;
      put(smart ?? free[rnd(free.length)], '◯'); if (!end('◯')) lock = false;
    });
  });
  const put = (i, m) => { a[i] = m; squares[i].textContent = m; c.pop(squares[i]); sfx('flap'); };
  const end = m => {
    const won = wins(a, 3, 3, 3, m); if (!won && a.includes('')) return false;
    lock = true; score += !won ? 40 : m === '✕' ? 100 : 0; c.score(score);
    info.textContent = !won ? 'Draw' : m === '✕' ? 'You win this round' : 'Computer wins this round';
    if (won && m === '◯') c.shake(); else sfx('point');
    c.later(1100, () => { if (round === 5) return c.over(score); round++; reset(); });
    return true;
  };
  const reset = () => { a = Array(9).fill(''); squares.forEach(s => s.textContent = ''); info.textContent = `Round ${round} of 5`; lock = false; };
  reset();
}),
game('fourrow', 'bauble', '4 in a Row', 'Drop baubles and connect four before the computer does. Faster wins score more.', c => {
  const info = c.el('p', '', c.root, 'You are red'), g = board(c, 7), a = Array(42).fill('');
  let moves = 0, lock = false;
  const drop = col => { for (let r = 5; r >= 0; r--) if (!a[r*7+col]) return r*7+col; return -1; };
  const squares = cells(c, g, 42, i => {
    if (lock || drop(i % 7) < 0) return;
    moves++; if (put(drop(i % 7), 'r')) return;
    lock = true; c.later(450, () => {
      const open = [3,2,4,1,5,0,6].filter(x => drop(x) >= 0);
      const find = m => open.find(x => tryMove(a, drop(x), m, () => wins(a, 7, 6, 4, m)));
      const safe = open.filter(x => { const i = drop(x); return i < 7 || !tryMove(a, i, 'y', () => tryMove(a, i - 7, 'r', () => wins(a, 7, 6, 4, 'r'))); });
      const pool = safe.length ? safe : open;
      const col = find('y') ?? find('r') ?? pool[rnd(Math.min(3, pool.length))];
      if (!put(drop(col), 'y')) lock = false;
    });
  });
  squares.forEach(s => { s.style.borderRadius = '50%'; });
  const put = (i, m) => {
    a[i] = m; squares[i].style.background = m === 'r' ? '#e34b5b' : '#f4c85b'; c.pop(squares[i]); sfx('flap');
    const won = wins(a, 7, 6, 4, m); if (!won && a.includes('')) return false;
    lock = true; const score = !won ? 200 : m === 'r' ? 1200 - moves*30 : moves*5;
    info.textContent = !won ? 'Draw' : m === 'r' ? 'You connected four' : 'Computer connected four';
    c.score(score); c.later(1200, () => c.over(score)); return true;
  };
}),
game('hangman', 'snowman', 'Hangman', 'Guess the winter words one letter at a time. Six mistakes and the snowman melts.', c => {
  const words = shuffle('SNOWFLAKE REINDEER CHIMNEY MISTLETOE SLEIGH GINGERBREAD ICICLE CAROL BLIZZARD STOCKING ORNAMENT FIREPLACE MITTEN TINSEL WREATH PENGUIN'.split(' '));
  const info = c.el('p', ''), art = c.el('div', ''), word = c.el('h2', ''), keys = c.el('div', 'keys abc'), buttons = {};
  const part = d => `<path class="part" pathLength="100" d="${d}"/>`;
  art.innerHTML = `<svg class="gallows" viewBox="0 0 200 180"><path d="M20 170H110M50 170V10H130V30"/><g class="man">${['M130 30a15 15 0 1 0 .1 0','M130 60V110','M130 70L105 92','M130 70L155 92','M130 110L110 145','M130 110L150 145'].map(part).join('')}</g></svg>`;
  const svg = art.firstChild;
  let w, used, miss = 0, score = 0, n = 0, lock = false;
  const draw = () => { svg.querySelectorAll('.part').forEach((p, i) => p.classList.toggle('on', i < miss)); svg.classList.toggle('dead', miss === 6); word.textContent = [...w].map(l => used.has(l) ? l : '_').join(' '); info.textContent = `Word ${n} · ${'❄'.repeat(6 - miss)} left`; };
  const next = () => { w = words[n++]; used = new Set(); miss = 0; lock = false; Object.values(buttons).forEach(b => b.disabled = false); draw(); };
  const guess = l => {
    if (lock || used.has(l)) return; used.add(l); buttons[l].disabled = true;
    if (w.includes(l)) { score += 10; c.score(score); sfx('point'); } else { miss++; c.shake(); }
    draw();
    if (miss === 6) { lock = true; word.textContent = w; c.later(1500, () => c.over(score)); }
    else if ([...w].every(x => used.has(x))) { lock = true; score += 50 + (6 - miss)*10; c.score(score); c.later(900, () => n === words.length ? c.over(score) : next()); }
  };
  for (const l of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') { buttons[l] = c.el('button', '', keys, l); buttons[l].onclick = () => guess(l); }
  c.on(window, 'keydown', e => { const l = e.key.toUpperCase(); if (buttons[l] && e.target.tagName !== 'INPUT' && !e.ctrlKey && !e.metaKey) guess(l); });
  next();
}),
game('mines', 'coal', 'Minesweeper', 'Open every safe tile and avoid the coal. Use Flag mode to mark suspects.', c => {
  const W = 8, mode = c.el('button', '', c.root, 'Flag mode off'), g = board(c, W);
  let flag = false, mines, open = 0, time = 0, lock = false;
  mode.onclick = () => { flag = !flag; mode.textContent = flag ? 'Flag mode on' : 'Flag mode off'; };
  const near = i => [-1,0,1].flatMap(dy => [-1,0,1].map(dx => [i % W + dx, Math.floor(i / W) + dy])).filter(([x,y]) => x >= 0 && x < W && y >= 0 && y < W).map(([x,y]) => y*W+x);
  const squares = cells(c, g, 64, i => {
    const s = squares[i]; if (lock || s.disabled) return;
    if (flag) { s.textContent = s.textContent ? '' : '🚩'; return; }
    if (s.textContent) return;
    if (!mines) { const safe = near(i); mines = new Set(shuffle([...Array(64).keys()].filter(j => !safe.includes(j))).slice(0, 10)); }
    if (mines.has(i)) { lock = true; mines.forEach(j => squares[j].textContent = '💣'); c.shake(); return c.later(1500, () => c.over(open*10)); }
    reveal(i); sfx('point'); c.score(open*10);
    if (open === 54) { lock = true; const total = 540 + Math.max(100, 1000 - time*5); c.score(total); c.later(900, () => c.over(total)); }
  });
  const reveal = i => {
    const s = squares[i]; if (s.disabled || mines.has(i)) return;
    s.disabled = true; s.style.background = '#1b2a44'; open++;
    const n = near(i).filter(j => mines.has(j)).length; s.textContent = n || '';
    if (!n) near(i).forEach(reveal);
  };
  c.every(1000, () => { if (mines && !lock) time++; });
}),
game('mazepaint', 'tree', 'Maze Paint', '10 levels. Swipe or use arrow keys to paint every tile. Faster clears score more.', c => {
  const info = c.el('p', ''), g = c.el('div', 'grid'), restart = c.el('button', '', c.root, 'Restart level');
  let level = 0, rows, x, y, painted, total, tiles, ball, t = 0, score = 0, lock = false;
  const label = () => info.textContent = `Level ${level + 1} of ${MAZES.length} · ${t}s`;
  const place = () => { const d = tiles[y*rows[0].length + x]; ball.style.cssText = `position:absolute;left:${d.offsetLeft}px;top:${d.offsetTop}px;width:${d.offsetWidth}px;height:${d.offsetWidth}px;border-radius:50%;background:#e34b5b;transition:left .18s,top .18s`; };
  const paint = () => { painted.add(x + ',' + y); tiles[y*rows[0].length + x].style.background = '#1f8a5b'; };
  const load = () => {
    rows = MAZES[level]; x = y = t = 0; painted = new Set(); total = rows.join('').split('.').length - 1; lock = false;
    g.replaceChildren(); g.style.cssText = `position:relative;gap:2px;grid-template-columns:repeat(${rows[0].length},1fr)`;
    tiles = [...rows.join('')].map(v => { const d = c.el('div', '', g); d.style.cssText = `aspect-ratio:1;border-radius:4px;background:${v === '#' ? '#ffffff0d' : '#d8e6f0'}`; return d; });
    ball = c.el('i', '', g); paint(); place(); label();
  };
  restart.onclick = () => { const spent = t; load(); t = spent; label(); };
  c.every(1000, () => { if (!lock) { t++; label(); } });
  c.dirs((dx, dy) => {
    if (lock) return; let moved = false;
    while (rows[y + dy]?.[x + dx] === '.') { x += dx; y += dy; paint(); moved = true; }
    if (!moved) return; sfx('flap'); place();
    if (painted.size === total) { lock = true; score += (level + 1)*100 + Math.max(0, 600 - t*5); c.score(score); sfx('win'); c.later(900, () => ++level === MAZES.length ? c.over(score) : load()); }
  });
  load();
}),
game('wordbuilder', 'letters', 'Word Builder', 'Make as many words of 3+ letters as you can from the big word. You have 90 seconds.', c => {
  const sets = [
    ['SNOWMAN', 'snow man men own now won son saw was owns swan moan mown moans woman women nap mow sow swam wow noon moon soon swoon'],
    ['REINDEER', 'rein deer dine ride nerd rind reed need dire diner rider drier end den red ire din reindeer dinner inner nine need seed rid'.replace(' seed', '')],
    ['FIREPLACE', 'fire place pale leap rice race care pear reap life file pile ripe face cape clap flip leaf peel feel free reel price flare piece pierce fierce epic ice pie lip lap air ear car cap arc ape are pea fee far fir ace'],
    ['CHIMNEY', 'chime chin mine men hen him nice mice inch yen hey icy chimney niche many my'.replace(' many', '')]
  ];
  const [base, list] = sets[rnd(sets.length)], ok = new Set(list.split(' ')), found = new Set();
  const clock = c.el('h2', ''), meter = c.el('div', 'meter'), bar = c.el('i', '', meter), slot = c.el('div', 'row'), tiles = c.el('div', 'row'), tools = c.el('div', 'row'), out = c.el('p', ''), mine = c.el('div', 'row');
  let score = 0, left = 90, word = '';
  const clear = () => { word = ''; slot.replaceChildren(); [...tiles.children].forEach(b => b.disabled = false); };
  const make = () => { tiles.replaceChildren(); clear(); shuffle([...base]).forEach((l, i) => { const b = c.el('button', 'tile', tiles, l); b.style.animationDelay = i*50 + 'ms'; b.onclick = () => { b.disabled = true; word += l; c.pop(c.el('b', 'chip', slot, l)); sfx('flap'); }; }); };
  c.el('button', '', tools, 'Add word').onclick = () => {
    const w = word.toLowerCase();
    if (found.has(w) || !ok.has(w) || w.length < 3) { out.textContent = found.has(w) ? 'You already found that' : 'Not in this round’s list'; c.shake(); }
    else { found.add(w); score += w.length*w.length; c.score(score); sfx('point'); out.textContent = `+${w.length*w.length}`; c.pop(out); c.el('span', 'chip', mine, w); }
    clear();
  };
  c.el('button', '', tools, 'Clear').onclick = clear;
  c.el('button', '', tools, 'Shuffle').onclick = make;
  const tick = () => { clock.textContent = `${left} seconds`; bar.style.width = left/.9 + '%'; };
  c.every(1000, () => { left--; tick(); if (left <= 0) c.over(score); });
  make(); tick();
})
);
})();
