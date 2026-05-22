// Database schema — creates all tables on startup (idempotent).
// SQLite via better-sqlite3 (synchronous API).

function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS assessments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      tier TEXT NOT NULL DEFAULT 'Lite',
      status TEXT NOT NULL DEFAULT 'draft',
      createdAt TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      assessmentId INTEGER NOT NULL,
      layer TEXT NOT NULL,
      prompt TEXT NOT NULL,
      inputType TEXT NOT NULL DEFAULT 'scale',
      options TEXT,
      weight REAL NOT NULL DEFAULT 1.0,
      orderIndex INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (assessmentId) REFERENCES assessments(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS responses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      assessmentId INTEGER NOT NULL,
      questionId INTEGER NOT NULL,
      value TEXT NOT NULL,
      createdAt TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (assessmentId) REFERENCES assessments(id) ON DELETE CASCADE,
      FOREIGN KEY (questionId) REFERENCES questions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS score_results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      assessmentId INTEGER NOT NULL,
      cri REAL NOT NULL,
      cvi REAL NOT NULL,
      compressionFormations TEXT NOT NULL,
      layerScores TEXT NOT NULL,
      createdAt TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (assessmentId) REFERENCES assessments(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      assessmentId INTEGER NOT NULL,
      tier TEXT NOT NULL,
      sections TEXT NOT NULL,
      progressionPathways TEXT NOT NULL,
      createdAt TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (assessmentId) REFERENCES assessments(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS rule_configs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      layer TEXT NOT NULL,
      marker TEXT NOT NULL,
      weighting REAL NOT NULL DEFAULT 1.0,
      interpretation TEXT NOT NULL,
      createdAt TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}

module.exports = { initSchema };
