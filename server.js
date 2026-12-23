const express = require('express'), fs = require('fs');
const GAMES = ['reaction','colorswitch','speedclick','santajump','lightsout','snake','stack','wordle','gifts','flappy','merge','memory','grinch','bells','breaker'];
const url = process.env.DATABASE_URL, FILE = 'scores.json';
let pool, rows = [];

async function init() {
  if (url) {
    const { Pool } = require('pg');
    pool = new Pool({ connectionString: url, ssl: url.includes('localhost') ? false : { rejectUnauthorized: false } });
    pool.on('error', e => console.error(e.message));
    await pool.query('CREATE TABLE IF NOT EXISTS scores(game text,key text,name text,score int,PRIMARY KEY(game,key))');
  } else if (fs.existsSync(FILE)) rows = JSON.parse(fs.readFileSync(FILE));
}
async function top(game) {
  if (pool) return (await pool.query('SELECT name,score FROM scores WHERE game=$1 ORDER BY score DESC LIMIT 10', [game])).rows;
  return rows.filter(r => r.game === game).sort((a, b) => b.score - a.score).slice(0, 10).map(({ name, score }) => ({ name, score }));
}
async function save(game, name, score) {
  const key = name.toLowerCase();
  if (pool) return pool.query('INSERT INTO scores VALUES($1,$2,$3,$4) ON CONFLICT(game,key) DO UPDATE SET score=GREATEST(scores.score,EXCLUDED.score)', [game, key, name, score]);
  const old = rows.find(r => r.game === game && r.key === key);
  if (old) old.score = Math.max(old.score, score); else rows.push({ game, key, name, score });
  fs.writeFileSync(FILE, JSON.stringify(rows));
}

const app = express(), wrap = f => (q, s, n) => f(q, s).catch(n);
const helmet = require('helmet'), compression = require('compression'), limit = require('express-rate-limit');
app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: { directives: {
  scriptSrc: ["'self'", 'https://gc.zgo.at'], imgSrc: ["'self'", 'data:', 'https://*.goatcounter.com'],
  mediaSrc: ["'self'", 'data:'], connectSrc: ["'self'", 'data:', 'https://*.goatcounter.com'],
  workerSrc: ["'self'", 'blob:'], upgradeInsecureRequests: null } } }), compression(), express.json({ limit: '2kb' }), express.static('public'));
for (const [name, file] of [['howler', 'howler/dist/howler.min.js'], ['confetti', 'canvas-confetti/dist/confetti.browser.js'], ['gsap', 'gsap/dist/gsap.min.js']])
  app.get(`/vendor/${name}.js`, (q, s) => s.sendFile(require('path').join(__dirname, 'node_modules', file)));
// Generous on purpose: a whole campus can share one IP address
app.use('/api/scores', limit({ windowMs: 60000, limit: 600, skip: q => q.method !== 'POST' }));
app.get('/api/podium', wrap(async (q, s) => {
  const players = {};
  for (const list of await Promise.all(GAMES.map(top))) list.forEach((r, i) => {
    const p = players[r.name.toLowerCase()] ||= { name: r.name, points: 0, games: 0 };
    p.points += 10 - i; p.games++;
  });
  s.json(Object.values(players).sort((a, b) => b.points - a.points || b.games - a.games).slice(0, 3));
}));
app.get('/api/scores/:game', wrap(async (q, s) => s.json(GAMES.includes(q.params.game) ? await top(q.params.game) : [])));
app.get('/api/champions', wrap(async (q, s) => {
  const all = await Promise.all(GAMES.map(async g => [g, (await top(g))[0]]));
  s.json(Object.fromEntries(all));
}));
app.post('/api/scores', wrap(async (q, s) => {
  const { game, score } = q.body || {};
  const name = String(q.body?.name || '').replace(/[<>]/g, '').trim().slice(0, 16);
  if (!GAMES.includes(game) || !name || !Number.isInteger(score) || score < 1 || score > 100000) return s.status(400).json({ error: 'Invalid score' });
  await save(game, name, score); s.json({ ok: true });
}));
init().then(() => app.listen(process.env.PORT || 3000, () => console.log('http://localhost:' + (process.env.PORT || 3000))))
  .catch(e => { console.error(e); process.exit(1); });
