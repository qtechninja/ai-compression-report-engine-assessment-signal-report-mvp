// RuleConfig model — governs the weighting tables used by the scoring engine.

module.exports = (db) => ({
  getAll() {
    return db.prepare('SELECT * FROM rule_configs ORDER BY layer ASC, id ASC').all();
  },

  getById(id) {
    return db.prepare('SELECT * FROM rule_configs WHERE id = ?').get(id);
  },

  create({ layer, marker, weighting = 1, interpretation }) {
    const info = db
      .prepare('INSERT INTO rule_configs (layer, marker, weighting, interpretation) VALUES (?, ?, ?, ?)')
      .run(layer, marker, weighting, interpretation);
    return this.getById(info.lastInsertRowid);
  },

  update(id, fields) {
    const existing = this.getById(id);
    if (!existing) return null;
    const merged = {
      layer: fields.layer ?? existing.layer,
      marker: fields.marker ?? existing.marker,
      weighting: fields.weighting ?? existing.weighting,
      interpretation: fields.interpretation ?? existing.interpretation,
    };
    db.prepare('UPDATE rule_configs SET layer = ?, marker = ?, weighting = ?, interpretation = ? WHERE id = ?')
      .run(merged.layer, merged.marker, merged.weighting, merged.interpretation, id);
    return this.getById(id);
  },

  delete(id) {
    const info = db.prepare('DELETE FROM rule_configs WHERE id = ?').run(id);
    return info.changes > 0;
  },
});
