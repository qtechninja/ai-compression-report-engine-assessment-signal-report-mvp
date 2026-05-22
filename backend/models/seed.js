// Seed realistic sample data so the MVP looks alive on first load.
// Idempotent: only seeds when the assessments table is empty.

const { LAYERS } = require('../lib/layers');
const { runScoring } = require('../lib/scoring');

// Governed rule weighting table — one marker per layer (plus a few extras).
const RULES = [
  { layer: 'strategy',   marker: 'Vision Clarity',        weighting: 1.6, interpretation: 'Clear, shared strategic intent compresses decision latency.' },
  { layer: 'strategy',   marker: 'Roadmap Cohesion',      weighting: 1.2, interpretation: 'A cohesive roadmap reduces conflicting initiatives.' },
  { layer: 'process',    marker: 'Cycle Time',            weighting: 1.3, interpretation: 'Shorter cycle times indicate efficient process compression.' },
  { layer: 'data',       marker: 'Source of Truth',       weighting: 1.4, interpretation: 'A single source of truth underpins reliable signals.' },
  { layer: 'technology', marker: 'Platform Coherence',    weighting: 1.0, interpretation: 'Coherent platforms reduce integration drag.' },
  { layer: 'talent',     marker: 'Capability Coverage',   weighting: 0.9, interpretation: 'Coverage of critical skills sustains momentum.' },
  { layer: 'governance', marker: 'Control Maturity',      weighting: 0.95, interpretation: 'Mature controls keep compression safe and auditable.' },
  { layer: 'culture',    marker: 'Adoption Velocity',     weighting: 0.8, interpretation: 'Faster adoption converts capability into outcomes.' },
  { layer: 'customer',   marker: 'Signal Fidelity',       weighting: 1.5, interpretation: 'High-fidelity customer signal anchors value.' },
];

// Question bank per layer (used to generate per-assessment questions).
const QUESTION_BANK = {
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
  technology: [
    { prompt: 'Rate the coherence of your technology platform.', inputType: 'scale', weight: 1.0 },
  ],
  talent: [
    { prompt: 'How well are critical capabilities covered?', inputType: 'scale', weight: 0.9 },
  ],
  governance: [
    { prompt: 'Rate the maturity of your control framework.', inputType: 'scale', weight: 0.95 },
  ],
  culture: [
    { prompt: 'How quickly do teams adopt new ways of working?', inputType: 'scale', weight: 0.8 },
  ],
  customer: [
    { prompt: 'Rate the fidelity of customer signal in decisions.', inputType: 'scale', weight: 1.5 },
    { prompt: 'Which best describes how you capture customer signal?', inputType: 'choice', weight: 1.0,
      options: ['Anecdotal', 'Periodic surveys', 'Continuous feedback', 'Closed-loop instrumentation'] },
  ],
};

// Assessment definitions with a "profile" used to deterministically pick answers.
const ASSESSMENTS = [
  { title: 'Acme Manufacturing — Q1 Readiness', tier: 'Comprehensive', profile: 'strong' },
  { title: 'Northwind Logistics — Baseline Scan', tier: 'Basic', profile: 'mixed' },
  { title: 'Globex Retail — Executive Signal', tier: 'Comprehensive', profile: 'fragmented' },
  { title: 'Initech Software — Lite Pulse', tier: 'Lite', profile: 'plateau' },
  { title: 'Umbrella Health — Compression Audit', tier: 'Comprehensive', profile: 'strong' },
  { title: 'Stark Industries — Rapid Scan', tier: 'Basic', profile: 'mixed' },
  { title: 'Wayne Enterprises — Signal Review', tier: 'Comprehensive', profile: 'fragmented' },
  { title: 'Soylent Foods — Lite Pulse', tier: 'Lite', profile: 'plateau' },
  { title: 'Hooli Cloud — Readiness Baseline', tier: 'Basic', profile: 'strong' },
  { title: 'Vandelay Imports — Draft Assessment', tier: 'Basic', profile: 'draft' },
  { title: 'Cyberdyne Systems — Executive Signal', tier: 'Comprehensive', profile: 'mixed' },
  { title: 'Pied Piper — Lite Pulse', tier: 'Lite', profile: 'strong' },
];

// Profile -> per-layer target signal (0..100) used to derive answers.
const PROFILES = {
  strong:     { strategy: 85, process: 78, data: 80, technology: 75, talent: 70, governance: 72, culture: 68, customer: 88 },
  mixed:      { strategy: 70, process: 50, data: 45, technology: 65, talent: 55, governance: 60, culture: 48, customer: 62 },
  fragmented: { strategy: 40, process: 35, data: 30, technology: 55, talent: 38, governance: 42, culture: 33, customer: 50 },
  plateau:    { strategy: 58, process: 55, data: 60, technology: 57, talent: 54, governance: 59, culture: 56, customer: 61 },
  draft:      null, // no responses yet
};

// Map a target signal (0..100) to a concrete answer for a question.
function answerFor(question, target) {
  if (question.inputType === 'scale') {
    // invert normaliseValue: signal = ((n-1)/4)*100  -> n = round(target/100*4)+1
    return String(Math.max(1, Math.min(5, Math.round((target / 100) * 4) + 1)));
  }
  if (question.inputType === 'choice') {
    const opts = question.options || [];
    if (!opts.length) return '';
    const idx = Math.max(0, Math.min(opts.length - 1, Math.round((target / 100) * (opts.length - 1))));
    return opts[idx];
  }
  // text
  if (target < 45) return 'Handoffs between teams introduce delays and rework.';
  if (target < 70) return 'Some friction remains but workarounds keep delivery moving.';
  return 'Process is well instrumented with clear ownership and fast feedback loops.';
}

function seed(db) {
  const count = db.prepare('SELECT COUNT(*) AS c FROM assessments').get().c;
  if (count > 0) return { seeded: false };

  // Rules first.
  const insertRule = db.prepare(
    'INSERT INTO rule_configs (layer, marker, weighting, interpretation) VALUES (?, ?, ?, ?)'
  );
  for (const r of RULES) insertRule.run(r.layer, r.marker, r.weighting, r.interpretation);
  const rules = db.prepare('SELECT * FROM rule_configs').all();

  const insertAssessment = db.prepare('INSERT INTO assessments (title, tier, status, createdAt) VALUES (?, ?, ?, ?)');
  const insertQuestion = db.prepare(
    'INSERT INTO questions (assessmentId, layer, prompt, inputType, options, weight, orderIndex) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  const insertResponse = db.prepare('INSERT INTO responses (assessmentId, questionId, value) VALUES (?, ?, ?)');
  const insertScore = db.prepare(
    'INSERT INTO score_results (assessmentId, cri, cvi, compressionFormations, layerScores) VALUES (?, ?, ?, ?, ?)'
  );
  const insertReport = db.prepare(
    'INSERT INTO reports (assessmentId, tier, sections, progressionPathways) VALUES (?, ?, ?, ?)'
  );

  const txn = db.transaction(() => {
    let dayOffset = ASSESSMENTS.length;
    for (const a of ASSESSMENTS) {
      const createdAt = new Date(Date.now() - dayOffset * 86400000).toISOString().slice(0, 19).replace('T', ' ');
      dayOffset -= 1;

      const profile = PROFILES[a.profile];
      const status = profile === null ? 'draft' : 'scored';
      const aInfo = insertAssessment.run(a.title, a.tier, status, createdAt);
      const assessmentId = aInfo.lastInsertRowid;

      // Questions across all 8 layers.
      let order = 0;
      const questionRows = [];
      for (const layer of LAYERS) {
        const bank = QUESTION_BANK[layer.key] || [];
        for (const q of bank) {
          const opts = q.options ? JSON.stringify(q.options) : null;
          const qInfo = insertQuestion.run(assessmentId, layer.key, q.prompt, q.inputType, opts, q.weight, order++);
          questionRows.push({
            id: qInfo.lastInsertRowid, layer: layer.key, inputType: q.inputType,
            options: opts, weight: q.weight, _opts: q.options || null,
          });
        }
      }

      if (profile === null) continue; // draft: no responses/score/report

      // Responses derived from the profile.
      const responseRows = [];
      for (const q of questionRows) {
        const target = profile[q.layer] ?? 50;
        const value = answerFor({ inputType: q.inputType, options: q._opts }, target);
        insertResponse.run(assessmentId, q.id, value);
        responseRows.push({ questionId: q.id, value });
      }

      // Run the governed scoring engine.
      const assessment = { id: assessmentId, title: a.title, tier: a.tier, status };
      const scoringQuestions = questionRows.map((q) => ({
        id: q.id, layer: q.layer, inputType: q.inputType, options: q.options, weight: q.weight,
      }));
      const result = runScoring({ assessment, questions: scoringQuestions, responses: responseRows, rules });

      insertScore.run(
        assessmentId,
        result.indices.cri,
        result.indices.cvi,
        JSON.stringify(result.formations),
        JSON.stringify(result.layerScores)
      );
      insertReport.run(
        assessmentId,
        a.tier,
        JSON.stringify(result.sections),
        JSON.stringify(result.pathways)
      );
    }
  });

  txn();
  return { seeded: true, assessments: ASSESSMENTS.length };
}

module.exports = { seed };
