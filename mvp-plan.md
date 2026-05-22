# MVP Plan: AI Compression Report Engine — Assessment & Signal Report MVP

## Description
A demo SaaS that runs a structured multi-step assessment, scores responses through a governed rules engine (CRI/CVI), and generates a tiered Executive Signal Report with a basic Compression Alignment Map visualisation.

## Tech Stack
- **frontend**: Next.js + React + Tailwind CSS
- **backend**: Node.js + Express
- **database**: PostgreSQL (via Prisma)
- **testing**: Playwright

## Features
1. Multi-step assessment flow — dynamic question forms with multi-format inputs (scale, choice, text) saved per session
2. Governed scoring engine — rule-based logic computes CRI/CVI scores and identifies compression formations from defined weighting tables (not generative-led)
3. Tiered report generation — produces Lite / Basic / Comprehensive Executive Signal Reports with tier-governed sections and constraints
4. Compression Alignment Map — basic visual map rendering signal scores across the 8 layers with priority intervention markers
5. Progression pathways panel — surfaces post-report next-step recommendations derived from score thresholds

## Pages
- Dashboard
- Assessment
- Report
- CompressionMap
- Admin/RulesConfig

## API Endpoints
- GET /api/assessments
- POST /api/assessments
- GET /api/assessments/:id/questions
- POST /api/assessments/:id/responses
- POST /api/assessments/:id/score
- GET /api/reports/:id
- GET /api/reports/:id/map
- GET /api/rules

## Data Models
### Assessment
Fields: id, title, tier, status, createdAt

### Question
Fields: id, assessmentId, layer, prompt, inputType, weight, createdAt

### Response
Fields: id, assessmentId, questionId, value, createdAt

### ScoreResult
Fields: id, assessmentId, cri, cvi, compressionFormations, createdAt

### Report
Fields: id, assessmentId, tier, sections, progressionPathways, createdAt

### RuleConfig
Fields: id, layer, marker, weighting, interpretation, createdAt
