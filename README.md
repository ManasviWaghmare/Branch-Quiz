# Swara's Branch Quiz (Full Stack)

A mobile-friendly "Which branch suits me?" quiz app with:
- **Frontend:** HTML/CSS/JS (dark neon theme, smooth animations)
- **Backend:** Node.js + Express API
- **Result storage:** anonymous shareable results saved in `data/results.json`

The quiz content is served by the backend, answers are scored on the backend, and each result gets a shareable link (`/result/:id`).

## Features
- 10-question quiz flow (one question at a time)
- Smooth scroll/transition animations (respects `prefers-reduced-motion`)
- Dark neon UI with glowing accents
- Shareable result card (copy text, copy link, WhatsApp, X)
- Backend APIs for quiz data, submission, result lookup, and stats
- Easy-to-edit quiz content in one place (`server.js`)

## Project structure
```text
branch-quiz-fullstack/
  server.js          # Express backend + quiz content + scoring
  package.json
  data/
    results.json     # Saved anonymous result records (auto-created)
  public/
    index.html       # Frontend markup
    styles.css       # Theme + responsive styles + animations
    app.js           # Frontend quiz logic + API calls
```

## Run locally
```bash
cd branch-quiz-fullstack
npm install
npm start
```

Then open: `http://localhost:3000`

For auto-restart during development (Node 20+):
```bash
npm run dev
```

## API endpoints
- `GET /api/health` — health check
- `GET /api/quiz` — quiz metadata + questions (no scoring weights exposed)
- `POST /api/submit` — submit answers and get computed result
  - body: `{ "answers": [{ "questionId": "q1", "optionId": "q1a" }, ...] }`
- `GET /api/result/:id` — fetch a saved shareable result
- `GET /api/stats` — anonymous aggregate counts by branch

## Customize the quiz (easy edits)
### 1) Quiz questions and results (content)
Edit `server.js` in the **`EASY EDIT ZONE — QUIZ CONTENT`** section:
- `QUESTIONS` — question text, option text, scoring weights
- `RESULTS` — result names, descriptions, traits, colors

### 2) Theme/colors (visuals)
Edit `public/styles.css` in the **`EASY EDIT ZONE — COLORS & THEME`** section:
- `--neon`, `--cyan`, `--pink`, background/text colors, glow values

### 3) UI text
Edit `public/index.html` for:
- Header name (`Swara`)
- Hero text
- Footer text

## Notes
- Results are stored anonymously (only result type + timestamp + answer count).
- `data/results.json` is capped to the most recent 2000 entries to keep it small.
- The frontend falls back gracefully with status/error messages if the backend is unavailable.
