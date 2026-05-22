// ScoreResult model.

function parse(row) {
  if (!row) return row;
  let compressionFormations = [];
  let layerScores = {};
  try { compressionFormations = JSON.parse(row.compressionFormations || '[]'); } catch (_) {}
  try { layerScores = JSON.parse(row.layerScores || '{}'); } catch (_) {}
  return { ...row, compressionFormations, layerScores };
}

module.exports = (db) => ({
  getByAssessment(assessmentId) {
    return parse(
      db
        .prepare('SELECT * FROM score_results WHERE assessmentId = ? ORDER BY datetime(createdAt) DESC LIMIT 1')
        .get(assessmentId)
    );
  },

  getById(id) {
    return parse(db.prepare('SELECT * FROM score_results WHERE id = ?').get(id));
  },

  create({ assessmentId, cri, cvi, compressionFormations, layerScores }) {
    const info = db
      .prepare(
        'INSERT INTO score_results (assessmentId, cri, cvi, compressionFormations, layerScores) VALUES (?, ?, ?, ?, ?)'
      )
      .run(
        assessmentId,
        cri,
        cvi,
        JSON.stringify(compressionFormations || []),
        JSON.stringify(layerScores || {})
      );
    return this.getById(info.lastInsertRowid);
  },
});
