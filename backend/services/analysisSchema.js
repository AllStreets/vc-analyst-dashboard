// Checks the model's reply against the shape the dashboard cards read.
// Anything missing or of the wrong type gets an empty fallback, never a made-up value.

const NO_THESIS = 'No investment thesis was returned for this startup.';

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

const text = (value) => {
  if (typeof value === 'string') return value.trim();
  return Number.isFinite(value) ? String(value) : '';
};

// A number from 0 to max (numeric strings allowed), otherwise null
const score = (value, max) => {
  const n = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  return Number.isFinite(n) && n >= 0 && n <= max ? n : null;
};

const textList = (value) => (Array.isArray(value) ? value.map(text).filter(Boolean) : []);

const objectList = (value, toItem) => (Array.isArray(value) ? value.filter(isObject).map(toItem) : []);

const hasContent = (value) => {
  if (Array.isArray(value)) return value.length > 0;
  if (isObject(value)) return Object.values(value).some(hasContent);
  return value !== null && value !== '';
};

const sections = {
  competitive: (s) => ({
    competitors: objectList(s.competitors, (c) => ({
      name: text(c.name),
      description: text(c.description),
      positioning: text(c.positioning),
      threatLevel: score(c.threatLevel, 10),
      marketSize: score(c.marketSize, 10),
      featureCompleteness: score(c.featureCompleteness, 10),
    })).filter((c) => c.name),
    differentiation: text(s.differentiation),
    marketPositioning: text(s.marketPositioning),
  }),
  market: (s) => ({
    tam: text(s.tam),
    sam: text(s.sam),
    som: text(s.som),
    cagr: text(s.cagr),
    segments: textList(s.segments),
    growthTrajectory: text(s.growthTrajectory),
  }),
  founder: (s) => {
    // Unknown counts are left out, so the card does not show them as zero
    const counts = {};
    for (const key of ['exits', 'failures', 'years']) {
      const n = score(s.trackRecordCounts?.[key], Number.MAX_SAFE_INTEGER);
      if (n !== null) counts[key] = n;
    }
    return {
      team: objectList(s.team, (m) => ({
        name: text(m.name),
        title: text(m.title),
        background: text(m.background),
        experience: text(m.experience),
        skills: textList(m.skills),
      })).filter(hasContent),
      trackRecord: text(s.trackRecord),
      trackRecordCounts: counts,
      domainExpertise: text(s.domainExpertise),
      founderMarketFit: score(s.founderMarketFit, 10),
    };
  },
  thesis: (s) => ({
    recommendation: text(s.recommendation).toLowerCase(),
    confidence: score(s.confidence, 100),
    highlights: textList(s.highlights),
    risks: textList(s.risks),
    oneLiner: text(s.oneLiner),
  }),
};

const confidenceKeys = {
  competitive: 'confidenceCompetitive',
  market: 'confidenceMarket',
  founder: 'confidenceFounder',
};

/**
 * Return { analysis, missing }, where missing names the sections that had no
 * usable content. Throws when every section is missing.
 */
const validateAnalysis = (reply) => {
  const analysis = {};
  const missing = [];

  for (const [name, normalise] of Object.entries(sections)) {
    analysis[name] = normalise(isObject(reply?.[name]) ? reply[name] : {});
    if (!hasContent(analysis[name])) missing.push(name);
  }

  if (missing.length === Object.keys(sections).length) {
    throw new Error('OpenAI response did not contain any analysis sections');
  }

  const { thesis } = analysis;
  if (!['go', 'no-go', 'watch'].includes(thesis.recommendation)) thesis.recommendation = 'watch';
  if (!thesis.oneLiner && missing.includes('thesis')) thesis.oneLiner = NO_THESIS;

  analysis.metadata = {};
  for (const [name, key] of Object.entries(confidenceKeys)) {
    const level = text(reply.metadata?.[key]).toLowerCase();
    const usable = !missing.includes(name) && ['high', 'medium', 'low'].includes(level);
    analysis.metadata[key] = usable ? level : 'low';
  }

  return { analysis, missing };
};

module.exports = { validateAnalysis, NO_THESIS };
