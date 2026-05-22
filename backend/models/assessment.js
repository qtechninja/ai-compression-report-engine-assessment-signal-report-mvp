// Assessment model — query functions over the assessments table.

module.exports = (db) => ({
  getAll() {
    return db.prepare('SELECT * FROM assessments ORDER BY datetime(createdAt) DESC').all();
  },

  getById(id) {
    return db.prepare('SELECT * FROM assessments WHERE id = ?').get(id);
  },

  create({ title, tier = 'Lite', status = 'draft' }) {
    const info = db
      .prepare('INSERT INTO assessments (title, tier, status) VALUES (?, ?, ?)')
      .run(title, tier, status);
    return this.getById(info.lastInsertRowid);
  },

  update(id, fields) {
    const existing = this.getById(id);
    if (!existing) return null;
    const merged = {
      title: fields.title ?? existing.title,
      tier: fields.tier ?? existing.tier,
      status: fields.status ?? existing.status,
    };
    db.prepare('UPDATE assessments SET title = ?, tier = ?, status = ? WHERE id = ?')
      .run(merged.title, merged.tier, merged.status, id);
    return this.getById(id);
  },

  delete(id) {
    const info = db.prepare('DELETE FROM assessments WHERE id = ?').run(id);
    return info.changes > 0;
  },

  // Aggregate counts for the dashboard.
  stats() {
    const total = db.prepare('SELECT COUNT(*) AS c FROM assessments').get().c;
    const scored = db.prepare("SELECT COUNT(*) AS c FROM assessments WHERE status = 'scored'").get().c;
    const reports = db.prepare('SELECT COUNT(*) AS c FROM reports').get().c;
    const avg = db.prepare('SELECT AVG(cri) AS cri, AVG(cvi) AS cvi FROM score_results').get();
    return {
      total,
      scored,
      reports,
      avgCri: avg.cri ? Math.round(avg.cri * 10) / 10 : 0,
      avgCvi: avg.cvi ? Math.round(avg.cvi * 10) / 10 : 0,
    };
  },
});
