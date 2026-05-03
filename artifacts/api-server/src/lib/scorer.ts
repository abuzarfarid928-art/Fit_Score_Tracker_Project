/**
 * FitScore Feature Extraction & Scoring Pipeline
 *
 * Pipeline:
 *   1. Tokenize + lemmatize resume and job description text
 *   2. Compute TF-IDF vectors and cosine similarity
 *   3. Compute keyword match ratio
 *   4. Compute technical skills match ratio
 *   5. Detect experience and education level alignment
 *   6. Pack into a feature vector [f0..f4]
 *   7. Feed into trained Logistic Regression model
 *   8. Scale predicted probability (0–1) to FitScore (0–100)
 */

import { LogisticRegressionModel, type ModelMetrics } from "./logistic-regression.js";
import { TRAINING_DATA } from "./training-data.js";
import { logger } from "./logger.js";

// ── Constants ─────────────────────────────────────────────────────────────────

const STOP_WORDS = new Set([
  "a","an","the","and","or","but","in","on","at","to","for","of","with","by",
  "from","is","are","was","were","be","been","being","have","has","had",
  "do","does","did","will","would","could","should","may","might","shall",
  "i","you","he","she","it","we","they","me","him","her","us","them",
  "this","that","these","those","my","your","his","its","our","their",
  "not","no","so","if","as","up","out","about","into","than","then",
  "can","all","also","more","any","most","other","such","well","just",
  "over","after","before","through","during","including","between",
]);

const TECH_SKILLS = new Set([
  "python","java","javascript","typescript","react","node","sql","aws","azure","gcp",
  "docker","kubernetes","git","linux","html","css","rest","api","graphql","mongodb",
  "postgresql","mysql","redis","elasticsearch","kafka","spark","hadoop","tensorflow",
  "pytorch","scikit","pandas","numpy","machine learning","deep learning","nlp",
  "agile","scrum","ci","cd","devops","microservices","vue","angular","express",
  "django","flask","spring","rails","ruby","php","swift","kotlin","c++","c#","go",
  "rust","scala","r","matlab","tableau","power bi","excel","salesforce","jira",
  "jenkins","terraform","ansible","bash","shell","data science","cloud","testing",
  "selenium","cypress","jest","pytest","security","networking","figma","sketch",
]);

const EXPERIENCE_PATTERNS = [
  { pattern: /\b(0|one|1)\s*[-–to]+\s*(1|2|one|two)\s*year/i, level: 1 },
  { pattern: /\b(1|2|one|two)\s*[-–to]+\s*(3|4|two|three|four)\s*year/i, level: 2 },
  { pattern: /\b(3|4|5|three|four|five)\s*[-–to]+\s*\d+\s*year/i, level: 3 },
  { pattern: /\b(5|6|7|8|9|10|\d{2})\s*\+?\s*year/i, level: 4 },
  { pattern: /\bentry.?level\b/i, level: 1 },
  { pattern: /\bjunior\b/i, level: 1 },
  { pattern: /\bmid.?level\b/i, level: 2 },
  { pattern: /\bsenior\b/i, level: 3 },
  { pattern: /\blead\b|\bstaff\b|\bprincipal\b/i, level: 4 },
  { pattern: /\bmanager\b|\bdirector\b|\bvp\b/i, level: 5 },
];

const EDUCATION_PATTERNS = [
  { pattern: /\bphd\b|\bdoctorate\b|\bd\.phil\b/i, level: 5 },
  { pattern: /\bmaster'?s?\b|\bmba\b|\bm\.s\b|\bm\.eng\b/i, level: 4 },
  { pattern: /\bbachelor'?s?\b|\bb\.s\b|\bb\.e\b|\bb\.tech\b|\bundergraduate\b/i, level: 3 },
  { pattern: /\bassociate'?s?\b|\ba\.s\b|\ba\.a\b/i, level: 2 },
  { pattern: /\bhigh school\b|\bdiploma\b|\bged\b/i, level: 1 },
];

// Feature names (must match order of feature vector)
const FEATURE_NAMES = [
  "cosine_similarity",
  "keyword_match_ratio",
  "skills_match_ratio",
  "experience_alignment",
  "education_alignment",
];

// ── Model (trained once at module load) ───────────────────────────────────────

export let modelMetrics: ModelMetrics | null = null;

const model = new LogisticRegressionModel(FEATURE_NAMES);

function initModel() {
  const start = Date.now();
  const metrics = model.train(TRAINING_DATA, {
    learningRate: 0.1,
    epochs: 1000,
    lambda: 0.01,
    testSplit: 0.2,
  });
  modelMetrics = metrics;
  const elapsed = Date.now() - start;

  logger.info(
    {
      trainSamples: metrics.trainSamples,
      testSamples: metrics.testSamples,
      accuracy: `${metrics.accuracy}%`,
      precision: `${metrics.precision}%`,
      recall: `${metrics.recall}%`,
      f1Score: `${metrics.f1Score}%`,
      rocAuc: `${metrics.rocAuc}%`,
      finalLoss: metrics.finalLoss,
      elapsedMs: elapsed,
    },
    "Logistic Regression model trained"
  );

  logger.info(
    { weights: metrics.featureWeights.map((f) => `${f.name}=${f.weight.toFixed(4)}`) },
    "Feature weights"
  );
}

initModel();

// ── NLP Helpers ───────────────────────────────────────────────────────────────

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s+#]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 2 && !STOP_WORDS.has(t));
}

function buildTfIdf(tokens: string[]): Map<string, number> {
  const freq = new Map<string, number>();
  for (const t of tokens) {
    freq.set(t, (freq.get(t) ?? 0) + 1);
  }
  const tf = new Map<string, number>();
  for (const [term, count] of freq) {
    tf.set(term, count / tokens.length);
  }
  return tf;
}

function cosineSimilarity(a: Map<string, number>, b: Map<string, number>): number {
  let dot = 0, magA = 0, magB = 0;
  for (const [term, valA] of a) {
    dot += valA * (b.get(term) ?? 0);
    magA += valA * valA;
  }
  for (const [, valB] of b) magB += valB * valB;
  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

function extractBigrams(tokens: string[]): string[] {
  const bigrams: string[] = [];
  for (let i = 0; i < tokens.length - 1; i++) {
    bigrams.push(`${tokens[i]} ${tokens[i + 1]}`);
  }
  return bigrams;
}

function extractLevel(patterns: typeof EXPERIENCE_PATTERNS, text: string): number {
  for (const { pattern, level } of [...patterns].reverse()) {
    if (pattern.test(text)) return level;
  }
  return 0;
}

// ── Feature Extraction ────────────────────────────────────────────────────────

export interface ExtractedFeatures {
  cosineSimilarity: number;    // f0: raw TF-IDF cosine sim [0,1]
  keywordMatchRatio: number;   // f1: matched job keywords / total [0,1]
  skillsMatchRatio: number;    // f2: matched tech skills / required [0,1]
  experienceAlignment: number; // f3: normalized exp level match [0,1]
  educationAlignment: number;  // f4: normalized edu level match [0,1]
  // Derived (used for UI display, not model input)
  jobUniqueTerms: string[];
  resumeTermSet: Set<string>;
  jobTf: Map<string, number>;
  foundSkills: string[];
  jobSkills: string[];
}

function extractFeatures(resumeText: string, jobDescription: string): ExtractedFeatures {
  const resumeTokens = tokenize(resumeText);
  const jobTokens = tokenize(jobDescription);
  const resumeBigrams = extractBigrams(resumeTokens);
  const jobBigrams = extractBigrams(jobTokens);

  const resumeTermSet = new Set([...resumeTokens, ...resumeBigrams]);
  const jobTermSet = new Set([...jobTokens, ...jobBigrams]);

  const resumeTf = buildTfIdf(resumeTokens);
  const jobTf = buildTfIdf(jobTokens);

  // f0: cosine similarity
  const cosSim = cosineSimilarity(resumeTf, jobTf);

  // f1: keyword match ratio
  const jobUniqueTerms = [...new Set(jobTokens)].filter((t) => !STOP_WORDS.has(t));
  const matchedTermCount = jobUniqueTerms.filter((t) => resumeTermSet.has(t)).length;
  const keywordMatchRatio = jobUniqueTerms.length > 0 ? matchedTermCount / jobUniqueTerms.length : 0;

  // f2: skills match ratio
  const jobSkills = [...TECH_SKILLS].filter((s) => {
    const parts = s.split(" ");
    return parts.every((p) => jobTermSet.has(p));
  });
  const foundSkills = jobSkills.filter((s) => {
    const parts = s.split(" ");
    return parts.every((p) => resumeTermSet.has(p));
  });
  const skillsMatchRatio = jobSkills.length > 0 ? foundSkills.length / jobSkills.length : 0.5;

  // f3: experience alignment [0, 1]
  const resumeExpLevel = extractLevel(EXPERIENCE_PATTERNS, resumeText);
  const jobExpLevel = extractLevel(EXPERIENCE_PATTERNS, jobDescription);
  let experienceAlignment = 0.7;
  if (resumeExpLevel > 0 && jobExpLevel > 0) {
    const diff = Math.abs(resumeExpLevel - jobExpLevel);
    if (diff === 0) experienceAlignment = 0.95;
    else if (diff === 1) experienceAlignment = 0.75;
    else if (diff === 2) experienceAlignment = 0.50;
    else experienceAlignment = 0.20;
  }

  // f4: education alignment [0, 1]
  const resumeEduLevel = extractLevel(EDUCATION_PATTERNS, resumeText);
  const jobEduLevel = extractLevel(EDUCATION_PATTERNS, jobDescription);
  let educationAlignment = 0.7;
  if (resumeEduLevel > 0 && jobEduLevel > 0) {
    if (resumeEduLevel >= jobEduLevel) educationAlignment = 0.90;
    else if (resumeEduLevel === jobEduLevel - 1) educationAlignment = 0.60;
    else educationAlignment = 0.30;
  }

  return {
    cosineSimilarity: cosSim,
    keywordMatchRatio,
    skillsMatchRatio,
    experienceAlignment,
    educationAlignment,
    jobUniqueTerms,
    resumeTermSet,
    jobTf,
    foundSkills,
    jobSkills,
  };
}

// ── Public Types ──────────────────────────────────────────────────────────────

export interface MatchedKeyword {
  keyword: string;
  found: boolean;
  importance: "high" | "medium" | "low";
}

export interface ScoreBreakdown {
  overallScore: number;
  semanticSimilarity: number;
  keywordMatch: number;
  skillsMatch: number;
  experienceAlignment: number;
  educationAlignment: number;
}

export interface AnalysisOutput {
  scores: ScoreBreakdown;
  matchedKeywords: MatchedKeyword[];
  missingKeywords: string[];
  strengths: string[];
  improvements: string[];
  verdict: "Excellent" | "Good" | "Fair" | "Poor";
}

// ── Main Scorer ───────────────────────────────────────────────────────────────

export function analyzeCompatibility(resumeText: string, jobDescription: string): AnalysisOutput {
  const f = extractFeatures(resumeText, jobDescription);

  // Build feature vector for the Logistic Regression model
  const featureVector = [
    f.cosineSimilarity,
    f.keywordMatchRatio,
    f.skillsMatchRatio,
    f.experienceAlignment,
    f.educationAlignment,
  ];

  // LR model predicts probability of compatibility [0, 1]
  const { probability } = model.predict(featureVector);

  // Scale probability to FitScore [0–100]
  const overallScore = Math.min(100, Math.round(probability * 100));

  // Scale individual features to display scores [0–100] for the breakdown UI
  const semanticSimilarity = Math.min(100, Math.round(f.cosineSimilarity * 350));
  const keywordMatch = Math.min(100, Math.round(f.keywordMatchRatio * 130));
  const skillsMatch = Math.min(
    100,
    Math.round(f.skillsMatchRatio * 100 + (f.jobSkills.length === 0 ? 50 : 0))
  );
  const experienceAlignmentScore = Math.round(f.experienceAlignment * 100);
  const educationAlignmentScore = Math.round(f.educationAlignment * 100);

  // Build keyword list ranked by TF-IDF weight in job description
  const rankedKeywords = f.jobUniqueTerms
    .filter((t) => t.length > 3)
    .sort((a, b) => (f.jobTf.get(b) ?? 0) - (f.jobTf.get(a) ?? 0))
    .slice(0, 30);

  const matchedKeywords: MatchedKeyword[] = rankedKeywords.map((kw, idx) => ({
    keyword: kw,
    found: f.resumeTermSet.has(kw),
    importance: idx < 8 ? "high" : idx < 18 ? "medium" : "low",
  }));

  const missingKeywords = matchedKeywords
    .filter((k) => !k.found && k.importance !== "low")
    .map((k) => k.keyword)
    .slice(0, 12);

  // ── Interpretable feedback (analogous to LR coefficient explanation) ──────
  const strengths: string[] = [];
  const improvements: string[] = [];

  if (semanticSimilarity >= 70)
    strengths.push("Strong overall textual alignment with the job description");
  else if (semanticSimilarity < 40)
    improvements.push("Use more language and terminology from the job posting throughout your resume");

  if (keywordMatch >= 70)
    strengths.push("Excellent keyword coverage — your resume matches most of the job's key terms");
  else if (keywordMatch < 40)
    improvements.push(`Add missing keywords naturally: ${missingKeywords.slice(0, 5).join(", ")}`);

  if (skillsMatch >= 70)
    strengths.push("Your technical skill set aligns well with the job requirements");
  else if (skillsMatch < 40)
    improvements.push("Highlight more of the required technical skills explicitly in your resume");

  if (experienceAlignmentScore >= 80)
    strengths.push("Your experience level is a strong match for what this role requires");
  else if (experienceAlignmentScore < 50)
    improvements.push("Experience level may not align — tailor your summary to address this gap");

  if (educationAlignmentScore >= 80)
    strengths.push("Your educational background meets or exceeds the job's requirements");
  else if (educationAlignmentScore < 50)
    improvements.push("Your education level may be below what's required — emphasize certifications or equivalent experience");

  if (f.foundSkills.length > 0)
    strengths.push(`Key skills matched: ${f.foundSkills.slice(0, 4).join(", ")}`);
  if (missingKeywords.length > 0)
    improvements.push(`Consider adding these keywords from the job posting: ${missingKeywords.slice(0, 6).join(", ")}`);

  if (strengths.length === 0)
    strengths.push("Resume has some relevant content that overlaps with the job description");
  if (improvements.length === 0)
    improvements.push("Tailor your resume summary to directly reference the role's responsibilities");

  // Verdict based on LR probability threshold ranges
  let verdict: "Excellent" | "Good" | "Fair" | "Poor";
  if (probability >= 0.75) verdict = "Excellent";
  else if (probability >= 0.55) verdict = "Good";
  else if (probability >= 0.35) verdict = "Fair";
  else verdict = "Poor";

  return {
    scores: {
      overallScore,
      semanticSimilarity,
      keywordMatch,
      skillsMatch,
      experienceAlignment: experienceAlignmentScore,
      educationAlignment: educationAlignmentScore,
    },
    matchedKeywords,
    missingKeywords,
    strengths: strengths.slice(0, 5),
    improvements: improvements.slice(0, 5),
    verdict,
  };
}
