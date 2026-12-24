const { OpenAI } = require('openai');
const { validateAnalysis } = require('./analysisSchema');
const { createCache } = require('./cache');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const CACHE_TTL_MS = 60 * 60 * 1000;
const CACHE_MAX_ENTRIES = 100;

// In-memory cache for analyses
const analysisCache = createCache({ ttlMs: CACHE_TTL_MS, maxEntries: CACHE_MAX_ENTRIES });

const buildAnalysisPrompt = (startupName) => {
  return `You are a expert VC analyst. Analyze the startup "${startupName}" and provide a comprehensive investment analysis.

Return a JSON response with EXACTLY this structure (no additional fields):
{
  "competitive": {
    "competitors": [
      {
        "name": "Competitor Name",
        "description": "Brief description",
        "positioning": "Market positioning",
        "threatLevel": 1-10,
        "marketSize": 1-10 (relative size of the competitor's addressable market or customer base, as a number),
        "featureCompleteness": 1-10 (how complete the competitor's product is, as a number)
      }
    ],
    "differentiation": "What makes this startup unique",
    "marketPositioning": "How they position themselves"
  },
  "market": {
    "tam": "$X.XB",
    "sam": "$X.XB",
    "som": "$X.XM",
    "cagr": "X%",
    "segments": ["Segment 1", "Segment 2", "Segment 3"],
    "growthTrajectory": "Description of market growth"
  },
  "founder": {
    "team": [
      {
        "name": "Name",
        "title": "Title",
        "background": "Brief background",
        "experience": "X years in industry",
        "skills": ["Skill 1", "Skill 2", "Skill 3"]
      }
    ],
    "trackRecord": "Success/failure summary",
    "trackRecordCounts": { "exits": 0, "failures": 0, "years": 0 },
    "domainExpertise": "Match to market",
    "founderMarketFit": 1-10
  },
  "thesis": {
    "recommendation": "go" or "no-go" or "watch",
    "confidence": 1-100,
    "highlights": ["Highlight 1", "Highlight 2", "Highlight 3"],
    "risks": ["Risk 1", "Risk 2", "Risk 3"],
    "oneLiner": "One sentence investment thesis"
  },
  "metadata": {
    "confidenceCompetitive": "high|medium|low",
    "confidenceMarket": "high|medium|low",
    "confidenceFounder": "high|medium|low"
  }
}

If you cannot find reliable information about this startup, use your best judgment and adjust confidence levels accordingly. Always return valid JSON.`;
};

const analyzeStartup = async (startupName) => {
  try {
    // Check cache first
    const cached = analysisCache.get(startupName);
    if (cached) {
      console.log(`Cache hit for ${startupName}`);
      return cached;
    }

    console.log(`Analyzing ${startupName}...`);

    const message = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      max_tokens: 2000,
      messages: [
        {
          role: 'user',
          content: buildAnalysisPrompt(startupName),
        },
      ],
    });

    // Extract JSON from response
    const responseText = message.choices[0].message.content;
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);

    if (!jsonMatch) {
      throw new Error('Could not parse JSON response from OpenAI');
    }

    let reply;
    try {
      reply = JSON.parse(jsonMatch[0]);
    } catch {
      throw new Error('Could not parse JSON response from OpenAI');
    }

    const { analysis, missing } = validateAnalysis(reply);

    if (missing.length === 0) {
      analysisCache.set(startupName, analysis);
    } else {
      // Not cached, so that searching again can get the full analysis
      console.log(`Incomplete analysis for ${startupName}, missing: ${missing.join(', ')}`);
    }

    return analysis;
  } catch (error) {
    console.error('Error analyzing startup:', error);
    throw error;
  }
};

module.exports = {
  analyzeStartup,
  CACHE_TTL_MS,
  CACHE_MAX_ENTRIES,
};
