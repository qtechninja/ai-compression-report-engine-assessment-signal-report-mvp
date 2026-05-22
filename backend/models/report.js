// Report model.

function parse(row) {
  if (!row) return row;
  let sections = [];
  let progressionPathways = [];
  try { sections = JSON.parse(row.sections || '[]'); } catch (_) {}
  try { progressionPathways = JSON.parse(row.progressionPathways || '[]'); } catch (_) {}
  return { ...row, sections, progressionPathways };
}

module.exports = (db) => ({
  getAll() {
    return db.prepare('SELECT * FROM reports ORDER BY datetime(createdAt) DESC').all().map(parse);
  },

  getById(id) {
    return parse(db.prepare('SELECT * FROM reports WHERE id = ?').get(id));
  },

  getByAssessment(assessmentId) {
    return parse(
      db
        .prepare('SELECT * FROM reports WHERE assessmentId = ? ORDER BY datetime(createdAt) DESC LIMIT 1')
        .get(assessmentId)
    );
  },

  create({ assessmentId, tier, sections, progressionPathways }) {
    const info = db
      .prepare('INSERT INTO reports (assessmentId, tier, sections, progressionPathways) VALUES (?, ?, ?, ?)')
      .run(assessmentId, tier, JSON.stringify(sections || []), JSON.stringify(progressionPathways || []));
    return this.getById(info.lastInsertRowid);
  },

  // Replace prior report for an assessment (one current report per assessment).
  upsertForAssessment(payload) {
    db.prepare('DELETE FROM reports WHERE assessmentId = ?').run(payload.assessmentId);
    return this.create(payload);
  },
});
