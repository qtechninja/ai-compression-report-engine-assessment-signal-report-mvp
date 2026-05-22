// The 8 governed compression layers used across the assessment, scoring engine,
// rules config, and the Compression Alignment Map.

const LAYERS = [
  { key: 'strategy',   name: 'Strategy Alignment',     short: 'Strategy' },
  { key: 'process',    name: 'Process Efficiency',     short: 'Process' },
  { key: 'data',       name: 'Data Integrity',         short: 'Data' },
  { key: 'technology', name: 'Technology Fabric',      short: 'Technology' },
  { key: 'talent',     name: 'Talent Readiness',       short: 'Talent' },
  { key: 'governance', name: 'Governance Controls',    short: 'Governance' },
  { key: 'culture',    name: 'Culture & Adoption',     short: 'Culture' },
  { key: 'customer',   name: 'Customer Signal',        short: 'Customer' },
];

const TIERS = ['Lite', 'Basic', 'Comprehensive'];

// Tier-governed report sections — each tier unlocks more sections.
const TIER_SECTIONS = {
  Lite: ['executive_summary', 'headline_signals'],
  Basic: ['executive_summary', 'headline_signals', 'layer_breakdown', 'compression_formations'],
  Comprehensive: [
    'executive_summary',
    'headline_signals',
    'layer_breakdown',
    'compression_formations',
    'intervention_priorities',
    'progression_pathways',
  ],
};

module.exports = { LAYERS, TIERS, TIER_SECTIONS };
