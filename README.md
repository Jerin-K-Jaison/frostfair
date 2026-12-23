# GECT Frostfair

## Test on your computer
1. Install Node.js 20 or newer (nodejs.org).
2. In this folder: `npm install`
3. `npm run dev` and open http://localhost:3000
4. Stop with Ctrl+C. Local scores are kept in `scores.json`.

To try on a phone on the same Wi-Fi, open http://YOUR-PC-IP:3000

## Checklist before launch
- Play all 25 games on a laptop and a phone.
- Finish a round with a name: it should appear on the leaderboard.
- Play again with a lower score: the best score should stay.

## Deploy on Render
1. Push this folder to a GitHub repository.
2. Create a free Postgres database (for example at neon.tech) and copy its connection string.
3. Render: New > Web Service > pick the repo. Build command `npm install`, start command `npm start`.
4. Add environment variable `DATABASE_URL` with the connection string.

Without DATABASE_URL, scores are lost whenever a free Render service restarts or sleeps.
To reset the board, run `DELETE FROM scores;` in the database.

## Games
The first row features Reaction Rush, Color Switch, Speed Clicker, Santa Jump, and Lights Out.

## Extras
- Visitor counts: create a GoatCounter site and put its code in GOATCOUNTER in public/fx.js.
- Add to home screen and offline loading need HTTPS (Render) or localhost.
- Sound and music buttons are in the header. Music starts off.
