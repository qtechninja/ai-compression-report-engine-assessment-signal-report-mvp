// Assessment routes — list/create/detail, questions, responses, scoring.

const express = require('express');
const { LAYERS, TIERS } = require('../lib/layers');
const { runScoring } = require('../lib/scoring');

// Default question bank reused when creating a fresh assessment.
const DEFAULT_BANK = {
  strategy: [
    { prompt: 'How clearly is the compression strategy articulated to leadership?', inputType: 'scale', weight: 1.5 },
    { prompt: 'Which best describes roadmap alignment across teams?', inputType: 'choice', weight: 1.2,
      options: ['No alignment', 'Loosely aligned', 'Mostly aligned', 'Fully aligned'] },
  ],
  process: [
    { prompt: 'Rate the efficiency of your core delivery process.', inputType: 'scale', weight: 1.3 },
    { prompt: 'Describe the biggest process bottleneck today.', inputType: 'text', weight: 0.8 },
  ],
  data: [
    { prompt: 'How reliable is your single source of truth?', inputType: 'scale', weight: 1.4 },
    { prompt: 'Select your current data governance maturity.', inputType: 'choice', weight: 1.1,
      options: ['Ad hoc', 'Defined', 'Managed', 'Optimised'] },
  ],
  technology: [{ prompt: 'Rate the coherence of your technology platform.', inputType: 'scale', weight: 1.0 }],
  talent: [{ prompt: 'How well are critical capabilities covered?', inputType: 'scale', weight: 0.9 }],
  governance: [{ prompt: 'Rate the maturity of your control framework.', inputType: 'scale', weight: 0.95 }],
  culture: [{ prompt: 'How quickly do teams adopt new ways of working?', inputType: 'scale', weight: 0.8 }],
  customer: [
    { prompt: 'Rate the fidelity of customer signal in decisions.', inputType: 'scale', weight: 1.5 },
    { prompt: 'Which best describes how you capture customer signal?', inputType: 'choice', weight: 1.0,
      options: ['Anecdotal', 'Periodic surveys', 'Continuous feedback', 'Closed-loop instrumentation'] },
  ],
};

module.exports = (models) => {
  const router = express.Router();
  const { assessments, questions, responses, scoreResults, reports, ruleConfigs } = models;

  // GET /api/assessments
  router.get('/', (req, res) => {
    try {
      const list = assessments.getAll().map((a) => {
        const score = scoreResults.getByAssessment(a.id);
        return { ...a, cri: score ? score.cri : null, cvi: score ? score.cvi : null };
      });
      res.json({ data: list });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to load assessments' });
    }
  });

  // GET /api/assessments/stats
  router.get('/stats', (req, res) => {
    try {
      res.json({ data: assessments.stats() });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to load stats' });
    }
  });

  // GET /api/assessments/:id
  router.get('/:id', (req, res) => {
    try {
      const a = assessments.getById(req.params.id);
      if (!a) return res.status(404).json({ error: 'Assessment not found' });
      const score = scoreResults.getByAssessment(a.id);
      const report = reports.getByAssessment(a.id);
      res.json({ data: { ...a, score: score || null, hasReport: !!report } });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to load assessment' });
    }
  });

  // POST /api/assessments  — creates assessment + a default question set.
  router.post('/', (req, res) => {
    try {
      const { title, tier = 'Lite' } = req.body || {};
      if (!title || !String(title).trim()) {
        return res.status(400).json({ error: 'Title is required' });
      }
      if (!TIERS.includes(tier)) {
        return res.status(400).json({ error: `Tier must be one of ${TIERS.join(', ')}` });
      }
      const created = assessments.create({ title: String(title).trim(), tier, status: 'draft' });

      let order = 0;
      for (const layer of LAYERS) {
        for (const q of DEFAULT_BANK[layer.key] || []) {
          questions.create({
            assessmentId: created.id, layer: layer.key, prompt: q.prompt,
            inputType: q.inputType, options: q.options || null, weight: q.weight, orderIndex: order++,
          });
        }
      }
      res.status(201).json({ data: created });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to create assessment' });
    }
  });

  // PUT /api/assessments/:id
  router.put('/:id', (req, res) => {
    try {
      const { title, tier, status } = req.body || {};
      if (tier && !TIERS.includes(tier)) {
        return res.status(400).json({ error: `Tier must be one of ${TIERS.join(', ')}` });
      }
      const updated = assessments.update(req.params.id, { title, tier, status });
      if (!updated) return res.status(404).json({ error: 'Assessment not found' });
      res.json({ data: updated });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to update assessment' });
    }
  });

  // DELETE /api/assessments/:id
  router.delete('/:id', (req, res) => {
    try {
      const ok = assessments.delete(req.params.id);
      if (!ok) return res.status(404).json({ error: 'Assessment not found' });
      res.json({ data: { id: Number(req.params.id) } });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to delete assessment' });
    }
  });

  // GET /api/assessments/:id/questions
  router.get('/:id/questions', (req, res) => {
    try {
      const a = assessments.getById(req.params.id);
      if (!a) return res.status(404).json({ error: 'Assessment not found' });
      const qs = questions.getByAssessment(a.id);
      const existing = responses.getByAssessment(a.id);
      const answers = {};
      for (const r of existing) answers[r.questionId] = r.value;
      res.json({ data: { questions: qs, answers, layers: LAYERS } });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to load questions' });
    }
  });

  // POST /api/assessments/:id/responses
  router.post('/:id/responses', (req, res) => {
    try {
      const a = assessments.getById(req.params.id);
      if (!a) return res.status(404).json({ error: 'Assessment not found' });
      const { responses: items } = req.body || {};
      if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: 'responses must be a non-empty array' });
      }
      const validIds = new Set(questions.getByAssessment(a.id).map((q) => q.id));
      for (const item of items) {
        if (!item || item.questionId === undefined || item.value === undefined) {
          return res.status(400).json({ error: 'Each response needs questionId and value' });
        }
        if (!validIds.has(Number(item.questionId))) {
          return res.status(400).json({ error: `Unknown questionId ${item.questionId}` });
        }
      }
      const saved = responses.saveMany(a.id, items.map((i) => ({ questionId: Number(i.questionId), value: i.value })));
      if (a.status === 'draft') assessments.update(a.id, { status: 'in_progress' });
      res.status(201).json({ data: saved });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to save responses' });
    }
  });

  // POST /api/assessments/:id/score  — run the governed scoring engine + build report.
  router.post('/:id/score', (req, res) => {
    try {
      const a = assessments.getById(req.params.id);
      if (!a) return res.status(404).json({ error: 'Assessment not found' });

      const qs = questions.getByAssessmentRaw(a.id);
      const rs = responses.getByAssessment(a.id);
      if (rs.length === 0) {
        return res.status(400).json({ error: 'No responses recorded — complete the assessment first' });
      }
      const rules = ruleConfigs.getAll();
      const result = runScoring({ assessment: a, questions: qs, responses: rs, rules });

      const score = scoreResults.create({
        assessmentId: a.id,
        cri: result.indices.cri,
        cvi: result.indices.cvi,
        compressionFormations: result.formations,
        layerScores: result.layerScores,
      });
      const report = reports.upsertForAssessment({
        assessmentId: a.id, tier: a.tier, sections: result.sections, progressionPathways: result.pathways,
      });
      assessments.update(a.id, { status: 'scored' });

      res.status(201).json({ data: { score, reportId: report.id } });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to score assessment' });
    }
  });

  return router;
};
