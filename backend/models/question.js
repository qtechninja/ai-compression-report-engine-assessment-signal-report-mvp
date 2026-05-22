// Question model.

function parse(row) {
  if (!row) return row;
  let options = null;
  try { options = row.options ? JSON.parse(row.options) : null; } catch (_) { options = null; }
  return { ...row, options };
}

module.exports = (db) => ({
  getByAssessment(assessmentId) {
    return db
      .prepare('SELECT * FROM questions WHERE assessmentId = ? ORDER BY orderIndex ASC, id ASC')
      .all(assessmentId)
      .map(parse);
  },

  getById(id) {
    return parse(db.prepare('SELECT * FROM questions WHERE id = ?').get(id));
  },

  // Raw row (options as stored string) — used by the scoring engine.
  getByAssessmentRaw(assessmentId) {
    return db
      .prepare('SELECT * FROM questions WHERE assessmentId = ? ORDER BY orderIndex ASC, id ASC')
      .all(assessmentId);
  },

  create({ assessmentId, layer, prompt, inputType = 'scale', options = null, weight = 1, orderIndex = 0 }) {
    const opts = options ? JSON.stringify(options) : null;
    const info = db
      .prepare(
        'INSERT INTO questions (assessmentId, layer, prompt, inputType, options, weight, orderIndex) VALUES (?, ?, ?, ?, ?, ?, ?)'
      )
      .run(assessmentId, layer, prompt, inputType, opts, weight, orderIndex);
    return this.getById(info.lastInsertRowid);
  },

  delete(id) {
    const info = db.prepare('DELETE FROM questions WHERE id = ?').run(id);
    return info.changes > 0;
  },
});
