const express = require('express');
const fs = require('fs');
const path = require('path');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');

const app = express();

const GAMES = [
  'reaction',
  'colorswitch',
  'speedclick',
  'santajump',
  'lightsout',
  'snake',
  'stack',
  'wordle',
  'gifts',
  'flappy',
  'merge',
  'memory',
  'grinch',
  'bells',
  'breaker'
];

const DATABASE_URL = process.env.DATABASE_URL;
const FILE = path.join(__dirname, 'scores.json');
const PUBLIC_DIR = path.join(__dirname, 'public');

let pool;
let rows = [];
let initPromise;

app.set('trust proxy', 1);

// Security and performance middleware

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        scriptSrc: ["'self'", 'https://gc.zgo.at'],
        imgSrc: ["'self'", 'data:', 'https://*.goatcounter.com'],
        mediaSrc: ["'self'", 'data:'],
        connectSrc: ["'self'", 'data:', 'https://*.goatcounter.com'],
        workerSrc: ["'self'", 'blob:'],
        upgradeInsecureRequests: null
      }
    }
  })
);

app.use(compression());
app.use(express.json({ limit: '2kb' }));

// Initialize database only once per server instance

async function init() {
  if (DATABASE_URL) {
    const { Pool } = require('pg');

    const isLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(DATABASE_URL);

    pool = new Pool({
      connectionString: DATABASE_URL,
      ssl: isLocal ? false : { rejectUnauthorized: true },
      // Neon connection strings use channel_binding=require (SCRAM-SHA-256-PLUS)
      enableChannelBinding: !isLocal,
      max: 5,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000
    });

    pool.on('error', error => {
      console.error('Database error:', error.message);
    });

    await pool.query(`
      CREATE TABLE IF NOT EXISTS scores (
        game TEXT,
        key TEXT,
        name TEXT,
        score INT,
        PRIMARY KEY (game, key)
      )
    `);

    console.log('PostgreSQL connected');
  } else {
    if (process.env.VERCEL) {
      throw new Error(
        'DATABASE_URL is required for persistent leaderboard storage on Vercel'
      );
    }

    if (fs.existsSync(FILE)) {
      rows = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    }
  }
}

function ensureInit() {
  if (!initPromise) {
    initPromise = init().catch(error => {
      initPromise = null;
      throw error;
    });
  }

  return initPromise;
}

// Get top 10 scores

async function top(game) {
  await ensureInit();

  if (pool) {
    const result = await pool.query(
      `SELECT name, score
       FROM scores
       WHERE game = $1
       ORDER BY score DESC
       LIMIT 10`,
      [game]
    );

    return result.rows;
  }

  return rows
    .filter(r => r.game === game)
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
    .map(({ name, score }) => ({ name, score }));
}

// Save player score

async function save(game, name, score) {
  await ensureInit();

  const key = name.toLowerCase();

  if (pool) {
    await pool.query(
      `INSERT INTO scores (game, key, name, score)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (game, key)
       DO UPDATE SET score = GREATEST(scores.score, EXCLUDED.score)`,
      [game, key, name, score]
    );

    return;
  }

  const old = rows.find(
    r => r.game === game && r.key === key
  );

  if (old) {
    old.score = Math.max(old.score, score);
  } else {
    rows.push({ game, key, name, score });
  }

  fs.writeFileSync(FILE, JSON.stringify(rows));
}

// Homepage

app.get('/', (req, res) => {
  res.redirect('/index.html');
});

// Serve static files locally.
// Vercel serves files in public/ through its CDN.

app.use(express.static(PUBLIC_DIR));

// Vendor libraries

for (const [name, file] of [
  ['howler', 'howler/dist/howler.min.js'],
  ['confetti', 'canvas-confetti/dist/confetti.browser.js'],
  ['gsap', 'gsap/dist/gsap.min.js']
]) {
  app.get(`/vendor/${name}.js`, (req, res) => {
    res.sendFile(
      path.join(__dirname, 'node_modules', file)
    );
  });
}

// Rate limiting

app.use(
  '/api/scores',
  rateLimit({
    windowMs: 60000,
    limit: 600,
    skip: req => req.method !== 'POST'
  })
);

// Overall podium

app.get('/api/podium', async (req, res, next) => {
  try {
    const players = {};

    const lists = await Promise.all(GAMES.map(top));

    lists.forEach(list => {
      list.forEach((r, i) => {
        const key = r.name.toLowerCase();

        const player = players[key] ||= {
          name: r.name,
          points: 0,
          games: 0
        };

        player.points += 10 - i;
        player.games++;
      });
    });

    res.json(
      Object.values(players)
        .sort(
          (a, b) =>
            b.points - a.points ||
            b.games - a.games
        )
        .slice(0, 3)
    );

  } catch (error) {
    next(error);
  }
});

// Individual game leaderboard

app.get('/api/scores/:game', async (req, res, next) => {
  try {
    const game = req.params.game;

    if (!GAMES.includes(game)) {
      return res.json([]);
    }

    res.json(await top(game));

  } catch (error) {
    next(error);
  }
});

// Game champions

app.get('/api/champions', async (req, res, next) => {
  try {
    const all = await Promise.all(
      GAMES.map(async game => [
        game,
        (await top(game))[0]
      ])
    );

    res.json(Object.fromEntries(all));

  } catch (error) {
    next(error);
  }
});

// Submit score

app.post('/api/scores', async (req, res, next) => {
  try {
    const { game, score } = req.body || {};

    const name = String(req.body?.name || '')
      .replace(/[<>]/g, '')
      .trim()
      .slice(0, 16);

    if (
      !GAMES.includes(game) ||
      !name ||
      !Number.isInteger(score) ||
      score < 1 ||
      score > 100000
    ) {
      return res.status(400).json({
        error: 'Invalid score'
      });
    }

    await save(game, name, score);

    res.json({ ok: true });

  } catch (error) {
    next(error);
  }
});

// Health check

app.get('/healthz', (req, res) => {
  res.json({ status: 'ok' });
});

// Error handler

app.use((error, req, res, next) => {
  console.error(error);

  if (res.headersSent) {
    return next(error);
  }

  res.status(500).json({
    error: 'Internal server error'
  });
});

// Local development server

if (require.main === module) {
  const PORT = process.env.PORT || 3000;

  ensureInit()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`Frostfair running at http://localhost:${PORT}`);
      });
    })
    .catch(error => {
      console.error(error);
      process.exit(1);
    });
}

// Export Express application for Vercel

module.exports = app;
