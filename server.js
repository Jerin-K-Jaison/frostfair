const express = require('express');
const fs = require('fs');
const path = require('path');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');

const app = express();
const GAMES = ['reaction','colorswitch','speedclick','santajump','lightsout','snake','stack','wordle','gifts','flappy','merge','memory','grinch','bells','breaker','tictactoe','fourrow','hangman','mines','mazepaint','wordbuilder','uno','scorehero','rareguess','hammer'];
const PUBLIC_DIR = path.join(__dirname, 'public');
const SCORE_FILE = path.join(__dirname, 'scores.json');
const NAME_FILE = path.join(__dirname, 'names.json');
let localNames = [];
const DATABASE_URL = process.env.DATABASE_URL;
let pool;
let initPromise;
let localRows = [];

app.set('trust proxy', 1);
app.use(helmet({
  contentSecurityPolicy: { directives: {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'", 'https://gc.zgo.at'],
    styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
    fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com'],
    imgSrc: ["'self'", 'data:', 'blob:', 'https://*.goatcounter.com'],
    mediaSrc: ["'self'", 'data:', 'blob:'],
    connectSrc: ["'self'", 'https://*.goatcounter.com'],
    workerSrc: ["'self'", 'blob:'],
    upgradeInsecureRequests: null
  }}
}));
app.use(compression());
app.use(express.json({ limit: '2kb' }));

async function initializeDatabase() {
  if (DATABASE_URL) {
    const { Pool } = require('pg');
    pool = new Pool({
      connectionString: DATABASE_URL,
      ssl: DATABASE_URL.includes('localhost') ? false : { rejectUnauthorized: false },
      max: 5,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 10000,
      query_timeout: 8000
    });
    pool.on('error', error => console.error('PostgreSQL pool error:', error.message));
    await pool.query(`CREATE TABLE IF NOT EXISTS scores (
      game TEXT NOT NULL,
      key TEXT NOT NULL,
      name TEXT NOT NULL,
      score INTEGER NOT NULL,
      PRIMARY KEY (game, key)
    )`);
    await pool.query(`CREATE TABLE IF NOT EXISTS player_names (
      key TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      token TEXT
    )`);
    await pool.query('ALTER TABLE player_names ADD COLUMN IF NOT EXISTS token TEXT');
    await pool.query(`INSERT INTO player_names (key, name)
      SELECT DISTINCT lower(trim(name)), trim(name) FROM scores
      ON CONFLICT (key) DO NOTHING`);
  } else {
    if (process.env.VERCEL) throw new Error('DATABASE_URL is required on Vercel for persistent leaderboard storage.');
    if (fs.existsSync(SCORE_FILE)) localRows = JSON.parse(fs.readFileSync(SCORE_FILE, 'utf8'));
    if (fs.existsSync(NAME_FILE)) localNames = JSON.parse(fs.readFileSync(NAME_FILE, 'utf8'));
    for (const row of localRows) {
      const key = String(row.name || '').trim().toLowerCase();
      if (key && !localNames.some(entry => entry.key === key)) localNames.push({ key, name: row.name });
    }
    fs.writeFileSync(NAME_FILE, JSON.stringify(localNames));
  }
}
// A name belongs to the first browser that uses it (identified by its private token).
async function reserveName(name, token) {
  await ensureInitialized();
  const key = name.toLowerCase();
  if (pool) {
    await pool.query(
      `INSERT INTO player_names (key, name, token) VALUES ($1, $2, $3)
       ON CONFLICT (key) DO UPDATE SET token = COALESCE(player_names.token, EXCLUDED.token)`,
      [key, name, token]
    );
    const { rows } = await pool.query('SELECT name, token FROM player_names WHERE key = $1', [key]);
    return { ok: rows[0]?.name === name && rows[0]?.token === token };
  }
  let entry = localNames.find(item => item.key === key);
  if (!entry) localNames.push(entry = { key, name, token });
  entry.token ||= token;
  fs.writeFileSync(NAME_FILE, JSON.stringify(localNames));
  return { ok: entry.name === name && entry.token === token };
}
function ensureInitialized() {
  if (!initPromise) initPromise = initializeDatabase().catch(error => { initPromise = null; throw error; });
  return initPromise;
}
async function getTop(game) {
  await ensureInitialized();
  if (pool) {
    const result = await pool.query('SELECT game, name, score FROM scores WHERE game = $1 ORDER BY score DESC, name ASC LIMIT 10', [game]);
    return result.rows;
  }
  return localRows.filter(row => row.game === game)
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
    .map(({ game, name, score }) => ({ game, name, score }));
}
// One query for every game's top 10, instead of one query per game.
async function getAllTop() {
  await ensureInitialized();
  if (!pool) return Promise.all(GAMES.map(game => getTop(game)));
  const { rows } = await pool.query(
    `SELECT game, name, score FROM (
       SELECT game, name, score,
         ROW_NUMBER() OVER (PARTITION BY game ORDER BY score DESC, name ASC) AS place
       FROM scores
     ) ranked WHERE place <= 10 ORDER BY game, place`
  );
  return GAMES.map(game => rows.filter(row => row.game === game));
}
async function saveScore(game, name, score) {
  await ensureInitialized();
  const key = name.toLowerCase();
  if (pool) {
    await pool.query(
      `INSERT INTO scores (game, key, name, score) VALUES ($1, $2, $3, $4)
       ON CONFLICT (game, key) DO UPDATE SET
       score = GREATEST(scores.score, EXCLUDED.score), name = EXCLUDED.name`,
      [game, key, name, score]
    );
    return;
  }
  const existing = localRows.find(row => row.game === game && row.key === key);
  if (existing) existing.score = Math.max(existing.score, score);
  else localRows.push({ game, key, name, score });
  fs.writeFileSync(SCORE_FILE, JSON.stringify(localRows));
}

// Local static hosting. Vercel serves public/ assets directly from its CDN.
app.get('/', (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'index.html')));
app.use(express.static(PUBLIC_DIR));

// Highest score each game can reasonably produce. Blocks obviously fake submissions.
const MAX_SCORE = { reaction: 7500, lightsout: 1200, memory: 2000, tictactoe: 500, fourrow: 1200, scorehero: 1250,
  rareguess: 500, hammer: 2400, speedclick: 2000, grinch: 500, mines: 1540, mazepaint: 11500 };
const readToken = req => String(req.body?.token || '').slice(0, 64);
app.use('/api/scores', rateLimit({ windowMs: 60000, limit: 3000, skip: req => req.method !== 'POST' }));
const asyncRoute = handler => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);

app.get('/healthz', (req, res) => res.json({ status: 'ok' }));
app.get('/api/scores/:game', asyncRoute(async (req, res) => {
  if (!GAMES.includes(req.params.game)) return res.json([]);
  res.json(await getTop(req.params.game));
}));
app.post('/api/names', asyncRoute(async (req, res) => {
  const name = String(req.body?.name || '').replace(/[<>]/g, '').trim().slice(0, 16);
  const token = readToken(req);
  if (!name) return res.status(400).json({ error: 'Enter a name first.' });
  if (token.length < 8) return res.status(400).json({ error: 'Please refresh the page and try again.' });
  const result = await reserveName(name, token);
  if (!result.ok) return res.status(409).json({ error: 'That name is already taken. Please choose a different name.' });
  res.json({ ok: true });
}));
app.get('/api/champions', asyncRoute(async (req, res) => {
  const lists = await getAllTop();
  const pairs = GAMES.map((game, i) => [game, lists[i][0] || null]);
  res.json(Object.fromEntries(pairs));
}));
app.get('/api/podium', asyncRoute(async (req, res) => {
  const players = {};
  const lists = await getAllTop();
  lists.forEach(list => list.forEach((row, index) => {
    const key = row.name.toLowerCase();
    const player = players[key] ||= { name: row.name, points: 0, games: 0 };
    player.points += 10 - index;
    player.games++;
  }));
  res.json(Object.values(players).sort((a, b) => b.points - a.points || b.games - a.games).slice(0, 3));
}));
app.post('/api/scores', asyncRoute(async (req, res) => {
  const { game, score } = req.body || {};
  const name = String(req.body?.name || '').replace(/[<>]/g, '').trim().slice(0, 16);
  if (!GAMES.includes(game) || !name || !Number.isInteger(score) || score < 1 || score > (MAX_SCORE[game] || 100000) || readToken(req).length < 8) {
    return res.status(400).json({ error: 'Invalid score' });
  }
  const reserved = await reserveName(name, readToken(req));
  if (!reserved.ok) return res.status(409).json({ error: 'That name is already taken. Please choose a different name.' });
  await saveScore(game, name, score);
  res.json({ ok: true });
}));

app.use((error, req, res, next) => {
  console.error(error);
  if (res.headersSent) return next(error);
  res.status(500).json({ error: 'Internal server error' });
});

// Vercel detects and invokes the exported Express app. Local development uses listen().
if (require.main === module) {
  const port = process.env.PORT || 3000;
  ensureInitialized().then(() => app.listen(port, () => console.log(`Frostfair running at http://localhost:${port}`)))
    .catch(error => { console.error(error); process.exit(1); });
}
module.exports = app;
