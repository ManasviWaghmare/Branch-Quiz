/**
 * Swara's Branch Quiz - Fullstack Server
 * --------------------------------------
 * - Serves the frontend from /public
 * - Provides quiz content via API
 * - Calculates results on the backend
 * - Stores anonymous shareable results in /data/results.json
 *
 * Run: npm install && npm start
 */

const express = require('express');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';

const DATA_DIR = path.join(__dirname, 'data');
const RESULTS_FILE = path.join(DATA_DIR, 'results.json');

app.use(express.json({ limit: '100kb' }));
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));

/* ==========================================================
   EASY EDIT ZONE — QUIZ CONTENT
   Edit questions, options, scores, and branch result copy here.
   ========================================================== */

const QUIZ_META = {
  title: "Which branch suits you?",
  subtitle: "A 10-question quiz by Swara to find your engineering vibe.",
  author: "Swara",
  totalQuestions: 10
};

const QUESTIONS = [
  {
    id: "q1",
    text: "When you face a tricky problem, what's your first move?",
    options: [
      { id: "q1a", text: "Break it into logic and write a plan step by step.", scores: { cse: 2, ece: 1 } },
      { id: "q1b", text: "Sketch how the parts connect and where signals flow.", scores: { ece: 2, ee: 1 } },
      { id: "q1c", text: "Build a quick prototype and see what works.", scores: { mech: 2, civil: 1 } },
      { id: "q1d", text: "Look at the bigger system and how it affects people.", scores: { civil: 2, chem: 1 } }
    ]
  },
  {
    id: "q2",
    text: "Which kind of project sounds the most fun?",
    options: [
      { id: "q2a", text: "An app that solves a real everyday problem.", scores: { cse: 2, it: 1 } },
      { id: "q2b", text: "A smart gadget that senses and reacts to the world.", scores: { ece: 2, ee: 1 } },
      { id: "q2c", text: "A machine or vehicle that moves with precision.", scores: { mech: 2, aero: 1 } },
      { id: "q2d", text: "A sustainable space or structure people can use.", scores: { civil: 2, chem: 1 } }
    ]
  },
  {
    id: "q3",
    text: "What do you enjoy learning about the most?",
    options: [
      { id: "q3a", text: "How software, data, and algorithms work.", scores: { cse: 2, it: 1 } },
      { id: "q3b", text: "How electricity powers devices and systems.", scores: { ee: 2, ece: 1 } },
      { id: "q3c", text: "How materials, forces, and motion behave.", scores: { mech: 2, civil: 1 } },
      { id: "q3d", text: "How substances transform and create new things.", scores: { chem: 2, biotech: 1 } }
    ]
  },
  {
    id: "q4",
    text: "Your ideal workspace looks like...",
    options: [
      { id: "q4a", text: "A laptop, headphones, and a clean digital setup.", scores: { cse: 2, it: 1 } },
      { id: "q4b", text: "A lab bench with circuits, wires, and tools.", scores: { ece: 2, ee: 1 } },
      { id: "q4c", text: "A workshop with models, parts, and measuring tools.", scores: { mech: 2, civil: 1 } },
      { id: "q4d", text: "A lab with samples, experiments, and safety gear.", scores: { chem: 2, biotech: 1 } }
    ]
  },
  {
    id: "q5",
    text: "Which compliment would make you happiest?",
    options: [
      { id: "q5a", text: "\"You always find the smartest solution.\"", scores: { cse: 2, it: 1 } },
      { id: "q5b", text: "\"You make complex systems actually work.\"", scores: { ece: 2, ee: 1 } },
      { id: "q5c", text: "\"You can build anything you imagine.\"", scores: { mech: 2, civil: 1 } },
      { id: "q5d", text: "\"You think about impact, not just output.\"", scores: { civil: 2, chem: 1 } }
    ]
  },
  {
    id: "q6",
    text: "When a team project starts, you naturally...",
    options: [
      { id: "q6a", text: "Set up the structure and handle the tech logic.", scores: { cse: 2, it: 1 } },
      { id: "q6b", text: "Figure out the technical connections and troubleshooting.", scores: { ece: 2, ee: 1 } },
      { id: "q6c", text: "Jump into making, testing, and improving the build.", scores: { mech: 2, civil: 1 } },
      { id: "q6d", text: "Plan the process and make sure it’s practical and safe.", scores: { civil: 2, chem: 1 } }
    ]
  },
  {
    id: "q7",
    text: "Pick a challenge you'd love to crack:",
    options: [
      { id: "q7a", text: "Making a website or AI tool faster and smarter.", scores: { cse: 2, it: 1 } },
      { id: "q7b", text: "Designing a device that uses less energy.", scores: { ee: 2, ece: 1 } },
      { id: "q7c", text: "Creating a machine that runs smoothly under pressure.", scores: { mech: 2, aero: 1 } },
      { id: "q7d", text: "Finding a cleaner way to produce something useful.", scores: { chem: 2, civil: 1 } }
    ]
  },
  {
    id: "q8",
    text: "Which subject feels most like your comfort zone?",
    options: [
      { id: "q8a", text: "Math, logic, or computer science.", scores: { cse: 2, it: 1 } },
      { id: "q8b", text: "Physics, especially electricity and waves.", scores: { ece: 2, ee: 1 } },
      { id: "q8c", text: "Physics, especially mechanics and motion.", scores: { mech: 2, civil: 1 } },
      { id: "q8d", text: "Chemistry or understanding how things are made.", scores: { chem: 2, biotech: 1 } }
    ]
  },
  {
    id: "q9",
    text: "What matters most in your future work?",
    options: [
      { id: "q9a", text: "Building things people use every day through tech.", scores: { cse: 2, it: 1 } },
      { id: "q9b", text: "Innovating with hardware and smart systems.", scores: { ece: 2, ee: 1 } },
      { id: "q9c", text: "Designing solid, reliable real-world solutions.", scores: { mech: 2, civil: 1 } },
      { id: "q9d", text: "Improving lives through sustainable processes.", scores: { chem: 2, civil: 1 } }
    ]
  },
  {
    id: "q10",
    text: "Pick the vibe that feels most like you:",
    options: [
      { id: "q10a", text: "Curious coder, always experimenting.", scores: { cse: 2, it: 1 } },
      { id: "q10b", text: "Tech tinkerer, obsessed with how things connect.", scores: { ece: 2, ee: 1 } },
      { id: "q10c", text: "Hands-on builder, happiest making it real.", scores: { mech: 2, civil: 1 } },
      { id: "q10d", text: "Thoughtful innovator, focused on useful change.", scores: { chem: 2, civil: 1 } }
    ]
  }
];

const RESULTS = {
  cse: {
    key: "cse",
    name: "Computer Science",
    tagline: "You think in systems, patterns, and possibilities.",
    description: "You're wired for logic, creativity, and problem-solving. Computer Science suits your curiosity about how ideas become products people can actually use. From apps to AI, you enjoy building smart solutions and improving them until they feel just right.",
    traits: ["Logical thinker", "Builder mindset", "Loves innovation", "Tech curious"],
    color: "#7CFF6B",
    glow: "rgba(124, 255, 107, 0.22)"
  },
  it: {
    key: "it",
    name: "Information Technology",
    tagline: "You make tech useful, connected, and human-friendly.",
    description: "You like the practical side of technology: making systems work smoothly for real people. IT fits your knack for organizing information, solving digital problems, and turning tech into something reliable and helpful.",
    traits: ["Practical problem-solver", "System organizer", "User-focused", "Adaptable"],
    color: "#3DF5FF",
    glow: "rgba(61, 245, 255, 0.22)"
  },
  ece: {
    key: "ece",
    name: "Electronics & Communication",
    tagline: "You love connecting ideas, signals, and smart devices.",
    description: "You're drawn to the magic behind gadgets and communication systems. ECE fits your interest in circuits, signals, and the hardware that makes modern tech come alive. You enjoy figuring out how things talk to each other.",
    traits: ["Detail-oriented", "Curious tinkerer", "System connector", "Future-ready"],
    color: "#6EE7FF",
    glow: "rgba(110, 231, 255, 0.22)"
  },
  ee: {
    key: "ee",
    name: "Electrical Engineering",
    tagline: "You're powered by big energy and bold ideas.",
    description: "You're fascinated by power, energy, and the systems that keep the world running. Electrical Engineering suits your drive to understand how electricity can be generated, controlled, and used efficiently to make life better.",
    traits: ["Analytical", "Energy-minded", "Precision focused", "Real-world impact"],
    color: "#FFD86A",
    glow: "rgba(255, 216, 106, 0.20)"
  },
  mech: {
    key: "mech",
    name: "Mechanical Engineering",
    tagline: "You were born to build, test, and make things move.",
    description: "You love seeing ideas take physical shape. Mechanical Engineering fits your hands-on mindset and your curiosity about machines, motion, and design. When something needs to be built or improved, you're in your element.",
    traits: ["Hands-on builder", "Design thinker", "Practical", "Problem solver"],
    color: "#FF9B5E",
    glow: "rgba(255, 155, 94, 0.20)"
  },
  civil: {
    key: "civil",
    name: "Civil Engineering",
    tagline: "You think big and build for the long run.",
    description: "You care about structures, spaces, and the systems communities rely on. Civil Engineering suits your ability to plan thoughtfully and imagine how real-world projects can be strong, useful, and built to last.",
    traits: ["Big-picture planner", "Grounded", "Community-minded", "Dependable"],
    color: "#7CFFB2",
    glow: "rgba(124, 255, 178, 0.20)"
  },
  chem: {
    key: "chem",
    name: "Chemical Engineering",
    tagline: "You turn curiosity into real-world transformation.",
    description: "You're interested in how materials change and how processes can be made smarter. Chemical Engineering fits your mix of science and practicality, especially if you like the idea of creating useful products in better, cleaner ways.",
    traits: ["Process thinker", "Science-driven", "Experimenter", "Impact-focused"],
    color: "#FF7AD9",
    glow: "rgba(255, 122, 217, 0.20)"
  },
  biotech: {
    key: "biotech",
    name: "Biotechnology",
    tagline: "You blend science and innovation to improve lives.",
    description: "You're curious about living systems and how science can solve human problems. Biotechnology suits your thoughtful, research-oriented side and your interest in using biology and tech together for meaningful impact.",
    traits: ["Research-minded", "Compassionate innovator", "Curious", "Detail-aware"],
    color: "#A7FF6A",
    glow: "rgba(167, 255, 106, 0.20)"
  },
  aero: {
    key: "aero",
    name: "Aerospace Engineering",
    tagline: "You're built for bold ideas that aim higher.",
    description: "You're drawn to motion, design, and pushing limits. Aerospace Engineering fits your love for precision and big challenges, whether it's flight, speed, or building systems that perform in demanding conditions.",
    traits: ["Ambitious", "Precision-driven", "Fearless learner", "Big dreamer"],
    color: "#8AD7FF",
    glow: "rgba(138, 215, 255, 0.20)"
  }
};

/* ==========================================================
   HELPERS
   ========================================================== */

function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(RESULTS_FILE)) fs.writeFileSync(RESULTS_FILE, JSON.stringify({ results: [] }, null, 2));
}

function readResultsStore() {
  ensureDataFile();
  try {
    const raw = fs.readFileSync(RESULTS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.results)) return { results: [] };
    return parsed;
  } catch {
    return { results: [] };
  }
}

function writeResultsStore(store) {
  ensureDataFile();
  const tmp = RESULTS_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(store, null, 2));
  fs.renameSync(tmp, RESULTS_FILE);
}

function getPublicQuestions() {
  return QUESTIONS.map(q => ({
    id: q.id,
    text: q.text,
    options: q.options.map(o => ({ id: o.id, text: o.text }))
  }));
}

function calculateScores(answers) {
  // answers: [{ questionId, optionId }]
  const scoreMap = {};
  Object.keys(RESULTS).forEach(k => { scoreMap[k] = 0; });

  const answerMap = new Map();
  for (const a of answers) {
    if (a && typeof a.questionId === 'string' && typeof a.optionId === 'string') {
      answerMap.set(a.questionId, a.optionId);
    }
  }

  for (const q of QUESTIONS) {
    const chosenOptionId = answerMap.get(q.id);
    if (!chosenOptionId) continue;
    const option = q.options.find(o => o.id === chosenOptionId);
    if (!option || !option.scores) continue;
    for (const [branch, points] of Object.entries(option.scores)) {
      if (typeof points === 'number' && Number.isFinite(points) && scoreMap.hasOwnProperty(branch)) {
        scoreMap[branch] += points;
      }
    }
  }

  return scoreMap;
}

function pickWinner(scoreMap) {
  let winnerKey = Object.keys(RESULTS)[0];
  let best = -Infinity;
  for (const key of Object.keys(RESULTS)) {
    const score = scoreMap[key] ?? 0;
    if (score > best) {
      best = score;
      winnerKey = key;
    }
  }
  return winnerKey;
}

function buildShareText(result) {
  return `I got ${result.name} on Swara's "Which Branch Suits You?" quiz! ${result.tagline}`;
}

function validateAnswersPayload(body) {
  if (!body || !Array.isArray(body.answers)) {
    return { ok: false, error: 'Request body must include an answers array.' };
  }
  if (body.answers.length !== QUESTIONS.length) {
    return { ok: false, error: `Please answer all ${QUESTIONS.length} questions.` };
  }

  // Validate each answer maps to a real question/option
  const seen = new Set();
  for (const ans of body.answers) {
    if (!ans || typeof ans.questionId !== 'string' || typeof ans.optionId !== 'string') {
      return { ok: false, error: 'Each answer must include questionId and optionId.' };
    }
    if (seen.has(ans.questionId)) {
      return { ok: false, error: 'Duplicate answer for a question was provided.' };
    }
    const question = QUESTIONS.find(q => q.id === ans.questionId);
    if (!question) {
      return { ok: false, error: `Unknown question: ${ans.questionId}` };
    }
    const option = question.options.find(o => o.id === ans.optionId);
    if (!option) {
      return { ok: false, error: `Invalid option for question: ${ans.questionId}` };
    }
    seen.add(ans.questionId);
  }

  // Ensure all questions answered
  for (const q of QUESTIONS) {
    if (!seen.has(q.id)) {
      return { ok: false, error: `Missing answer for ${q.id}.` };
    }
  }

  return { ok: true };
}

function makeId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return crypto.randomBytes(16).toString('hex');
}

/* ==========================================================
   API ROUTES
   ========================================================== */

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'branch-quiz', author: QUIZ_META.author, time: new Date().toISOString() });
});

// Quiz metadata + questions (no scores exposed)
app.get('/api/quiz', (_req, res) => {
  res.json({
    meta: QUIZ_META,
    questions: getPublicQuestions(),
    branches: Object.values(RESULTS).map(r => ({ key: r.key, name: r.name }))
  });
});

// Submit answers, calculate + persist result, return shareable result
app.post('/api/submit', (req, res) => {
  const validation = validateAnswersPayload(req.body);
  if (!validation.ok) {
    return res.status(400).json({ ok: false, error: validation.error });
  }

  const scoreMap = calculateScores(req.body.answers);
  const winnerKey = pickWinner(scoreMap);
  const result = RESULTS[winnerKey];

  const record = {
    id: makeId(),
    winnerKey,
    createdAt: new Date().toISOString(),
    // Store only minimal info (no personal data)
    answersCount: req.body.answers.length
  };

  const store = readResultsStore();
  store.results.push(record);
  // Keep file from growing forever (simple cap)
  if (store.results.length > 2000) {
    store.results = store.results.slice(-2000);
  }
  writeResultsStore(store);

  res.json({
    ok: true,
    resultId: record.id,
    shareText: buildShareText(result),
    result: {
      key: result.key,
      name: result.name,
      tagline: result.tagline,
      description: result.description,
      traits: result.traits,
      color: result.color,
      glow: result.glow
    }
  });
});

// Fetch a shared result by ID (for share links)
app.get('/api/result/:id', (req, res) => {
  const id = String(req.params.id || '').trim();
  if (!id || id.length > 100) {
    return res.status(400).json({ ok: false, error: 'Invalid result ID.' });
  }

  const store = readResultsStore();
  const record = store.results.find(r => r.id === id);
  if (!record) {
    return res.status(404).json({ ok: false, error: 'Result not found.' });
  }

  const result = RESULTS[record.winnerKey];
  if (!result) {
    return res.status(404).json({ ok: false, error: 'Result type not found.' });
  }

  res.json({
    ok: true,
    resultId: record.id,
    createdAt: record.createdAt,
    shareText: buildShareText(result),
    result: {
      key: result.key,
      name: result.name,
      tagline: result.tagline,
      description: result.description,
      traits: result.traits,
      color: result.color,
      glow: result.glow
    }
  });
});

// Simple aggregate stats (anonymous)
app.get('/api/stats', (_req, res) => {
  const store = readResultsStore();
  const counts = {};
  Object.keys(RESULTS).forEach(k => { counts[k] = 0; });
  for (const r of store.results) {
    if (r && counts.hasOwnProperty(r.winnerKey)) counts[r.winnerKey] += 1;
  }
  const total = store.results.length;
  res.json({
    ok: true,
    totalResults: total,
    countsByBranch: counts
  });
});

// SPA/share fallback
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Error handler
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error('Server error:', err);
  res.status(500).json({ ok: false, error: 'Unexpected server error.' });
});

ensureDataFile();
app.listen(PORT, HOST, () => {
  console.log(`Swara's Branch Quiz running at http://${HOST}:${PORT}`);
});
