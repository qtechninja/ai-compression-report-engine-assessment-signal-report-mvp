require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet());
// CORS: allow configured frontend, Render domains, and localhost for dev
app.use(cors({
  origin: (origin, cb) => {
    if (!origin) return cb(null, true);
    if (origin.endsWith('.onrender.com') || origin.includes('localhost')) return cb(null, true);
    if (process.env.FRONTEND_URL && origin === process.env.FRONTEND_URL) return cb(null, true);
    cb(null, true); // permissive for MVP demos
  },
}));
app.use(morgan('dev'));
app.use(express.json());

// Database setup
const Database = require('better-sqlite3');
const path = require('path');
const dbPath = path.join(__dirname, 'data.db');
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
app.locals.db = db;

// Initialise schema + seed sample data on startup.
const { initSchema } = require('./models/schema');
const { seed } = require('./models/seed');
initSchema(db);
try {
  const result = seed(db);
  if (result.seeded) console.log(`Seeded ${result.assessments} sample assessments`);
} catch (e) {
  console.error('Seed failed:', e.message);
}

// Build model layer bound to this db connection.
const models = {
  assessments: require('./models/assessment')(db),
  questions: require('./models/question')(db),
  responses: require('./models/response')(db),
  scoreResults: require('./models/scoreResult')(db),
  reports: require('./models/report')(db),
  ruleConfigs: require('./models/ruleConfig')(db),
};

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/assessments', require('./routes/assessments')(models));
app.use('/api/reports', require('./routes/reports')(models));
app.use('/api/rules', require('./routes/rules')(models));

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
