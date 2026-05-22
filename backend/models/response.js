// Response model.

module.exports = (db) => ({
  getByAssessment(assessmentId) {
    return db
      .prepare('SELECT * FROM responses WHERE assessmentId = ? ORDER BY id ASC')
      .all(assessmentId);
  },

  // Upsert-style save: replace any existing response for the same question.
  save({ assessmentId, questionId, value }) {
    const existing = db
      .prepare('SELECT id FROM responses WHERE assessmentId = ? AND questionId = ?')
      .get(assessmentId, questionId);
    if (existing) {
      db.prepare('UPDATE responses SET value = ?, createdAt = datetime(\'now\') WHERE id = ?')
        .run(String(value), existing.id);
      return db.prepare('SELECT * FROM responses WHERE id = ?').get(existing.id);
    }
    const info = db
      .prepare('INSERT INTO responses (assessmentId, questionId, value) VALUES (?, ?, ?)')
      .run(assessmentId, questionId, String(value));
    return db.prepare('SELECT * FROM responses WHERE id = ?').get(info.lastInsertRowid);
  },

  // Save many responses in one transaction.
  saveMany(assessmentId, items) {
    const txn = db.transaction((rows) => {
      const out = [];
      for (const r of rows) out.push(this.save({ assessmentId, questionId: r.questionId, value: r.value }));
      return out;
    });
    return txn(items);
  },
});
