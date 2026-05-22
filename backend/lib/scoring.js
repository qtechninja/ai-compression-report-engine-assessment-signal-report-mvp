// Governed scoring engine — deterministic, rule-based (NOT generative).
// Computes per-layer signal scores, CRI/CVI indices, and identifies
// compression formations from defined weighting tables.

const { LAYERS, TIER_SECTIONS } = require('./layers');

// Normalise any raw response value to a 0..100 signal contribution.
function normaliseValue(question, rawValue) {
  const type = question.inputType;
  if (type === 'scale') {
    // scale 1..5 -> 0..100
    const n = Number(rawValue);
    if (!Number.isFinite(n)) return 0;
    return Math.max(0, Math.min(100, ((n - 1) / 4) * 100));
  }
  if (type === 'choice') {
    // choice options scored by position: first=low, last=high
    let options = [];
    try { options = JSON.parse(question.options || '[]'); } catch (_) { options = []; }
    const idx = options.indexOf(rawValue);
    if (idx < 0 || options.length < 2) return 50;
    return (idx / (options.length - 1)) * 100;
  }
  if (type === 'text') {
    // qualitative: presence + length signal, capped
    const len = String(rawValue || '').trim().length;
    if (len === 0) return 0;
    return Math.min(100, 40 + Math.min(60, len / 4));
  }
  return 0;
}

// Compute weighted per-layer scores from questions + responses.
function computeLayerScores(questions, responses, rules) {
  const responseByQ = {};
  for (const r of responses) responseByQ[r.questionId] = r.value;

  // Rule weighting multiplier per layer (defaults to 1).
  const layerRuleWeight = {};
  for (const rule of rules || []) {
    layerRuleWeight[rule.layer] = (layerRuleWeight[rule.layer] || 0) + Number(rule.weighting || 1);
  }

  const acc = {};
  for (const l of LAYERS) acc[l.key] = { weighted: 0, weight: 0 };

  for (const q of questions) {
    if (!acc[q.layer]) continue;
    const raw = responseByQ[q.id];
    if (raw === undefined) continue;
    const signal = normaliseValue(q, raw);
    const w = Number(q.weight || 1);
    acc[q.layer].weighted += signal * w;
    acc[q.layer].weight += w;
  }

  const scores = {};
  for (const l of LAYERS) {
    const a = acc[l.key];
    let base = a.weight > 0 ? a.weighted / a.weight : 0;
    // Apply governed rule weighting as a gentle multiplier (normalised around 1).
    const rw = layerRuleWeight[l.key];
    if (rw && rw > 0) {
      const factor = Math.min(1.15, 0.9 + (rw / 10));
      base = Math.min(100, base * factor);
    }
    scores[l.key] = Math.round(base * 10) / 10;
  }
  return scores;
}

// CRI = Compression Readiness Index (mean of all layer signals).
// CVI = Compression Value Index (weighted toward high-leverage layers).
function computeIndices(layerScores) {
  const keys = LAYERS.map((l) => l.key);
  const vals = keys.map((k) => layerScores[k] || 0);
  const cri = vals.reduce((a, b) => a + b, 0) / vals.length;

  // Value-weighted: strategy, customer and data carry more business value.
  const valueWeights = {
    strategy: 1.6, customer: 1.5, data: 1.4, process: 1.1,
    technology: 1.0, governance: 0.9, talent: 0.8, culture: 0.7,
  };
  let wsum = 0, wtot = 0;
  for (const k of keys) {
    const w = valueWeights[k] || 1;
    wsum += (layerScores[k] || 0) * w;
    wtot += w;
  }
  const cvi = wtot > 0 ? wsum / wtot : 0;

  return {
    cri: Math.round(cri * 10) / 10,
    cvi: Math.round(cvi * 10) / 10,
  };
}

// Identify compression formations from layer-score patterns (governed thresholds).
function identifyFormations(layerScores) {
  const formations = [];
  const entries = LAYERS.map((l) => ({ ...l, score: layerScores[l.key] || 0 }));

  const low = entries.filter((e) => e.score < 45);
  const high = entries.filter((e) => e.score >= 75);
  const mid = entries.filter((e) => e.score >= 45 && e.score < 75);

  if (high.length >= 4) {
    formations.push({
      name: 'Dense Alignment Core',
      severity: 'positive',
      layers: high.map((e) => e.short),
      detail: 'Multiple layers show strong, mutually reinforcing signal density.',
    });
  }
  if (low.length >= 3) {
    formations.push({
      name: 'Fragmentation Cluster',
      severity: 'critical',
      layers: low.map((e) => e.short),
      detail: 'A cluster of weak layers indicates structural fragmentation risk.',
    });
  }
  // Strategy/Process divergence — readiness gap formation.
  const strat = layerScores.strategy || 0;
  const proc = layerScores.process || 0;
  if (Math.abs(strat - proc) >= 25) {
    formations.push({
      name: 'Strategy–Execution Divergence',
      severity: 'warning',
      layers: ['Strategy', 'Process'],
      detail: `A ${Math.round(Math.abs(strat - proc))}-point gap between strategy and process signals an execution drag.`,
    });
  }
  // Data/Technology lag formation.
  if ((layerScores.data || 0) < 50 && (layerScores.technology || 0) >= 60) {
    formations.push({
      name: 'Data Underpinning Lag',
      severity: 'warning',
      layers: ['Data', 'Technology'],
      detail: 'Technology capability outpaces data integrity — compounding compression debt.',
    });
  }
  if (mid.length === entries.length) {
    formations.push({
      name: 'Plateau Formation',
      severity: 'warning',
      layers: entries.map((e) => e.short),
      detail: 'All layers cluster in mid-range — no decisive momentum in any direction.',
    });
  }
  if (formations.length === 0) {
    formations.push({
      name: 'Balanced Signal Field',
      severity: 'positive',
      layers: [],
      detail: 'No adverse formations detected. Signals are balanced across layers.',
    });
  }
  return formations;
}

// Derive progression pathways from score thresholds (post-report next steps).
function deriveProgressionPathways(layerScores, indices) {
  const pathways = [];
  const sorted = LAYERS.map((l) => ({ ...l, score: layerScores[l.key] || 0 }))
    .sort((a, b) => a.score - b.score);

  // Lowest two layers become priority interventions.
  for (const e of sorted.slice(0, 2)) {
    pathways.push({
      title: `Stabilise ${e.name}`,
      priority: e.score < 35 ? 'High' : 'Medium',
      trigger: `${e.short} signal at ${e.score}`,
      recommendation:
        e.score < 35
          ? `Run a focused remediation sprint on ${e.name.toLowerCase()} before scaling other layers.`
          : `Schedule a targeted uplift for ${e.name.toLowerCase()} within the next planning cycle.`,
    });
  }

  if (indices.cri >= 70) {
    pathways.push({
      title: 'Advance to Comprehensive Assessment',
      priority: 'Low',
      trigger: `CRI at ${indices.cri}`,
      recommendation: 'Readiness is strong — graduate to a comprehensive-tier deep-dive assessment.',
    });
  } else if (indices.cri < 45) {
    pathways.push({
      title: 'Foundational Re-baseline',
      priority: 'High',
      trigger: `CRI at ${indices.cri}`,
      recommendation: 'Overall readiness is low — re-baseline foundations before further investment.',
    });
  }

  if (indices.cvi - indices.cri >= 8) {
    pathways.push({
      title: 'Capture High-Value Leverage',
      priority: 'Medium',
      trigger: `CVI (${indices.cvi}) exceeds CRI (${indices.cri})`,
      recommendation: 'High-value layers are ahead of overall readiness — concentrate investment there.',
    });
  }

  return pathways;
}

// Build tier-governed report sections.
function buildReportSections(tier, ctx) {
  const allowed = TIER_SECTIONS[tier] || TIER_SECTIONS.Lite;
  const { layerScores, indices, formations, pathways, title } = ctx;
  const sections = [];

  const band = (v) => (v >= 70 ? 'Strong' : v >= 45 ? 'Developing' : 'At Risk');

  if (allowed.includes('executive_summary')) {
    sections.push({
      key: 'executive_summary',
      title: 'Executive Summary',
      body:
        `${title} returned a Compression Readiness Index (CRI) of ${indices.cri} ` +
        `and a Compression Value Index (CVI) of ${indices.cvi}, placing overall readiness in the ` +
        `"${band(indices.cri)}" band. ${formations.length} signal formation(s) were detected across the 8 layers.`,
    });
  }
  if (allowed.includes('headline_signals')) {
    const top = LAYERS.map((l) => ({ ...l, score: layerScores[l.key] || 0 }))
      .sort((a, b) => b.score - a.score);
    sections.push({
      key: 'headline_signals',
      title: 'Headline Signals',
      body: `Strongest layer: ${top[0].name} (${top[0].score}). Weakest layer: ${top[top.length - 1].name} (${top[top.length - 1].score}).`,
      metrics: [
        { label: 'CRI', value: indices.cri, band: band(indices.cri) },
        { label: 'CVI', value: indices.cvi, band: band(indices.cvi) },
      ],
    });
  }
  if (allowed.includes('layer_breakdown')) {
    sections.push({
      key: 'layer_breakdown',
      title: 'Layer Breakdown',
      body: 'Signal score and band for each of the 8 governed layers.',
      rows: LAYERS.map((l) => ({
        layer: l.name,
        score: layerScores[l.key] || 0,
        band: band(layerScores[l.key] || 0),
      })),
    });
  }
  if (allowed.includes('compression_formations')) {
    sections.push({
      key: 'compression_formations',
      title: 'Compression Formations',
      body: 'Patterns detected by the governed rules engine.',
      formations,
    });
  }
  if (allowed.includes('intervention_priorities')) {
    const priorities = LAYERS.map((l) => ({ ...l, score: layerScores[l.key] || 0 }))
      .filter((l) => l.score < 60)
      .sort((a, b) => a.score - b.score)
      .map((l) => ({ layer: l.name, score: l.score, urgency: l.score < 40 ? 'Immediate' : 'Planned' }));
    sections.push({
      key: 'intervention_priorities',
      title: 'Intervention Priorities',
      body: priorities.length
        ? 'Layers below the 60-point governance threshold, ordered by urgency.'
        : 'No layers fall below the intervention threshold.',
      priorities,
    });
  }
  if (allowed.includes('progression_pathways')) {
    sections.push({
      key: 'progression_pathways',
      title: 'Progression Pathways',
      body: 'Recommended next steps derived from score thresholds.',
      pathways,
    });
  }

  return sections;
}

// Full scoring run for an assessment.
function runScoring({ assessment, questions, responses, rules }) {
  const layerScores = computeLayerScores(questions, responses, rules);
  const indices = computeIndices(layerScores);
  const formations = identifyFormations(layerScores);
  const pathways = deriveProgressionPathways(layerScores, indices);
  const sections = buildReportSections(assessment.tier, {
    layerScores, indices, formations, pathways, title: assessment.title,
  });
  return { layerScores, indices, formations, pathways, sections };
}

module.exports = {
  normaliseValue,
  computeLayerScores,
  computeIndices,
  identifyFormations,
  deriveProgressionPathways,
  buildReportSections,
  runScoring,
};
