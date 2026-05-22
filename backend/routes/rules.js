// Rule config routes — governs the scoring engine weighting tables.

const express = require('express');
const { LAYERS } = require('../lib/layers');

const LAYER_KEYS = LAYERS.map((l) => l.key);

module.exports = (models) => {
  const router = express.Router();
  const { ruleConfigs } = models;

  // GET /api/rules
  router.get('/', (req, res) => {
    try {
      res.json({ data: ruleConfigs.getAll(), layers: LAYERS });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to load rules' });
    }
  });

  // POST /api/rules
  router.post('/', (req, res) => {
    try {
      const { layer, marker, weighting, interpretation } = req.body || {};
      if (!layer || !LAYER_KEYS.includes(layer)) {
        return res.status(400).json({ error: `layer must be one of ${LAYER_KEYS.join(', ')}` });
      }
      if (!marker || !String(marker).trim()) {
        return res.status(400).json({ error: 'marker is required' });
      }
      const w = Number(weighting);
      if (!Number.isFinite(w) || w < 0 || w > 5) {
        return res.status(400).json({ error: 'weighting must be a number between 0 and 5' });
      }
      if (!interpretation || !String(interpretation).trim()) {
        return res.status(400).json({ error: 'interpretation is required' });
      }
      const created = ruleConfigs.create({
        layer, marker: String(marker).trim(), weighting: w, interpretation: String(interpretation).trim(),
      });
      res.status(201).json({ data: created });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to create rule' });
    }
  });

  // PUT /api/rules/:id
  router.put('/:id', (req, res) => {
    try {
      const { layer, marker, weighting, interpretation } = req.body || {};
      if (layer && !LAYER_KEYS.includes(layer)) {
        return res.status(400).json({ error: `layer must be one of ${LAYER_KEYS.join(', ')}` });
      }
      if (weighting !== undefined) {
        const w = Number(weighting);
        if (!Number.isFinite(w) || w < 0 || w > 5) {
          return res.status(400).json({ error: 'weighting must be a number between 0 and 5' });
        }
      }
      const updated = ruleConfigs.update(req.params.id, {
        layer, marker, weighting: weighting !== undefined ? Number(weighting) : undefined, interpretation,
      });
      if (!updated) return res.status(404).json({ error: 'Rule not found' });
      res.json({ data: updated });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to update rule' });
    }
  });

  // DELETE /api/rules/:id
  router.delete('/:id', (req, res) => {
    try {
      const ok = ruleConfigs.delete(req.params.id);
      if (!ok) return res.status(404).json({ error: 'Rule not found' });
      res.json({ data: { id: Number(req.params.id) } });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to delete rule' });
    }
  });

  return router;
};
