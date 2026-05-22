// Report routes — list, single report, and the Compression Alignment Map.

const express = require('express');
const { LAYERS } = require('../lib/layers');

module.exports = (models) => {
  const router = express.Router();
  const { reports, assessments, scoreResults } = models;

  // GET /api/reports
  router.get('/', (req, res) => {
    try {
      const list = reports.getAll().map((r) => {
        const a = assessments.getById(r.assessmentId);
        const score = scoreResults.getByAssessment(r.assessmentId);
        return {
          id: r.id,
          assessmentId: r.assessmentId,
          title: a ? a.title : 'Unknown',
          tier: r.tier,
          cri: score ? score.cri : null,
          cvi: score ? score.cvi : null,
          createdAt: r.createdAt,
        };
      });
      res.json({ data: list });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to load reports' });
    }
  });

  // GET /api/reports/by-assessment/:assessmentId  — resolve the current report for an assessment.
  router.get('/by-assessment/:assessmentId', (req, res) => {
    try {
      const r = reports.getByAssessment(req.params.assessmentId);
      if (!r) return res.status(404).json({ error: 'No report for this assessment yet' });
      res.json({ data: { id: r.id } });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to resolve report' });
    }
  });

  // GET /api/reports/:id
  router.get('/:id', (req, res) => {
    try {
      const r = reports.getById(req.params.id);
      if (!r) return res.status(404).json({ error: 'Report not found' });
      const a = assessments.getById(r.assessmentId);
      const score = scoreResults.getByAssessment(r.assessmentId);
      res.json({
        data: {
          ...r,
          title: a ? a.title : 'Unknown',
          assessmentStatus: a ? a.status : null,
          cri: score ? score.cri : null,
          cvi: score ? score.cvi : null,
          layerScores: score ? score.layerScores : {},
          formations: score ? score.compressionFormations : [],
        },
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to load report' });
    }
  });

  // GET /api/reports/:id/map  — Compression Alignment Map data.
  router.get('/:id/map', (req, res) => {
    try {
      const r = reports.getById(req.params.id);
      if (!r) return res.status(404).json({ error: 'Report not found' });
      const a = assessments.getById(r.assessmentId);
      const score = scoreResults.getByAssessment(r.assessmentId);
      const layerScores = score ? score.layerScores : {};

      const layers = LAYERS.map((l) => {
        const value = layerScores[l.key] || 0;
        return {
          key: l.key,
          name: l.name,
          short: l.short,
          value,
          band: value >= 70 ? 'Strong' : value >= 45 ? 'Developing' : 'At Risk',
          // priority intervention marker on the weakest layers
          intervention: value < 45,
        };
      });

      res.json({
        data: {
          reportId: r.id,
          assessmentId: r.assessmentId,
          title: a ? a.title : 'Unknown',
          tier: r.tier,
          cri: score ? score.cri : null,
          cvi: score ? score.cvi : null,
          layers,
          formations: score ? score.compressionFormations : [],
        },
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to load alignment map' });
    }
  });

  return router;
};
