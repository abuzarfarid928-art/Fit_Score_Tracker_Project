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
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (const [term, valA] of a) {
    dot += valA * (b.get(term) ?? 0);
    magA += valA * valA;
  }
  for (const [, valB] of b) {
    magB += valB * valB;
  }
  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

function extractLevel(patterns: typeof EXPERIENCE_PATTERNS, text: string): number {
  for (const { pattern, level } of patterns.slice().reverse()) {
    if (pattern.test(text)) return level;
  }
  return 0;
}

function extractBigrams(tokens: string[]): string[] {
  const bigrams: string[] = [];
  for (let i = 0; i < tokens.length - 1; i++) {
    bigrams.push(`${tokens[i]} ${tokens[i + 1]}`);
  }
  return bigrams;
}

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

export function analyzeCompatibility(resumeText: string, jobDescription: string): AnalysisOutput {
  const resumeTokens = tokenize(resumeText);
  const jobTokens = tokenize(jobDescription);
  const resumeBigrams = extractBigrams(resumeTokens);
  const jobBigrams = extractBigrams(jobTokens);

  const resumeAllTerms = [...resumeTokens, ...resumeBigrams];
  const jobAllTerms = [...jobTokens, ...jobBigrams];

  const resumeTf = buildTfIdf(resumeTokens);
  const jobTf = buildTfIdf(jobTokens);

  const rawSimilarity = cosineSimilarity(resumeTf, jobTf);
  const semanticSimilarity = Math.min(100, Math.round(rawSimilarity * 350));

  const jobTermSet = new Set(jobAllTerms);
  const resumeTermSet = new Set(resumeAllTerms);

  const jobUniqueTerms = [...new Set(jobTokens)].filter((t) => !STOP_WORDS.has(t));
  const matchedTerms = jobUniqueTerms.filter((t) => resumeTermSet.has(t));
  const keywordMatchRaw = jobUniqueTerms.length > 0 ? matchedTerms.length / jobUniqueTerms.length : 0;
  const keywordMatch = Math.min(100, Math.round(keywordMatchRaw * 130));

  const jobSkills = [...TECH_SKILLS].filter((s) => {
    const parts = s.split(" ");
    return parts.every((p) => jobTermSet.has(p)) || jobTf.has(s.replace(/\s/g, ""));
  });

  const resumeSkillSet = new Set([...resumeTokens, ...resumeBigrams]);
  const foundSkills = jobSkills.filter((s) => {
    const parts = s.split(" ");
    return parts.every((p) => resumeSkillSet.has(p));
  });

  const skillsMatchRaw = jobSkills.length > 0 ? foundSkills.length / jobSkills.length : 0.5;
  const skillsMatch = Math.min(100, Math.round(skillsMatchRaw * 100 + (jobSkills.length === 0 ? 50 : 0)));

  const resumeExpLevel = extractLevel(EXPERIENCE_PATTERNS, resumeText);
  const jobExpLevel = extractLevel(EXPERIENCE_PATTERNS, jobDescription);
  let experienceAlignment = 70;
  if (resumeExpLevel > 0 && jobExpLevel > 0) {
    const diff = Math.abs(resumeExpLevel - jobExpLevel);
    if (diff === 0) experienceAlignment = 95;
    else if (diff === 1) experienceAlignment = 75;
    else if (diff === 2) experienceAlignment = 50;
    else experienceAlignment = 30;
  }

  const resumeEduLevel = extractLevel(EDUCATION_PATTERNS, resumeText);
  const jobEduLevel = extractLevel(EDUCATION_PATTERNS, jobDescription);
  let educationAlignment = 70;
  if (resumeEduLevel > 0 && jobEduLevel > 0) {
    if (resumeEduLevel >= jobEduLevel) educationAlignment = 90;
    else if (resumeEduLevel === jobEduLevel - 1) educationAlignment = 65;
    else educationAlignment = 40;
  }

  const overallScore = Math.min(
    100,
    Math.round(
      semanticSimilarity * 0.30 +
      keywordMatch * 0.30 +
      skillsMatch * 0.20 +
      experienceAlignment * 0.10 +
      educationAlignment * 0.10
    )
  );

  const jobKeywords = jobUniqueTerms
    .filter((t) => t.length > 3)
    .sort((a, b) => (jobTf.get(b) ?? 0) - (jobTf.get(a) ?? 0))
    .slice(0, 30);

  const matchedKeywords: MatchedKeyword[] = jobKeywords.map((kw, idx) => ({
    keyword: kw,
    found: resumeTermSet.has(kw),
    importance: idx < 8 ? "high" : idx < 18 ? "medium" : "low",
  }));

  const missingKeywords = matchedKeywords
    .filter((k) => !k.found && k.importance !== "low")
    .map((k) => k.keyword)
    .slice(0, 12);

  const strengths: string[] = [];
  const improvements: string[] = [];

  if (semanticSimilarity >= 70) strengths.push("Strong overall textual alignment with the job description");
  else if (semanticSimilarity < 40) improvements.push("Use more language and terminology from the job posting throughout your resume");

  if (keywordMatch >= 70) strengths.push("Excellent keyword coverage — your resume matches most of the job's key terms");
  else if (keywordMatch < 40) improvements.push(`Add missing keywords naturally: ${missingKeywords.slice(0, 5).join(", ")}`);

  if (skillsMatch >= 70) strengths.push("Your technical skill set aligns well with the job requirements");
  else if (skillsMatch < 40) improvements.push("Highlight more of the required technical skills explicitly in your resume");

  if (experienceAlignment >= 80) strengths.push("Your experience level is a strong match for what this role requires");
  else if (experienceAlignment < 50) improvements.push("Experience level may not align — tailor your summary to address this gap");

  if (educationAlignment >= 80) strengths.push("Your educational background meets or exceeds the job's requirements");
  else if (educationAlignment < 50) improvements.push("Your education level may be below what's required — consider emphasizing certifications or equivalent experience");

  if (foundSkills.length > 0) strengths.push(`Key skills matched: ${foundSkills.slice(0, 4).join(", ")}`);
  if (missingKeywords.length > 0) improvements.push(`Consider adding these keywords from the job posting: ${missingKeywords.slice(0, 6).join(", ")}`);

  if (strengths.length === 0) strengths.push("Resume has some relevant content that overlaps with the job description");
  if (improvements.length === 0) improvements.push("Tailor your resume summary to directly reference the role's responsibilities");

  let verdict: "Excellent" | "Good" | "Fair" | "Poor";
  if (overallScore >= 75) verdict = "Excellent";
  else if (overallScore >= 55) verdict = "Good";
  else if (overallScore >= 35) verdict = "Fair";
  else verdict = "Poor";

  return {
    scores: {
      overallScore,
      semanticSimilarity,
      keywordMatch,
      skillsMatch,
      experienceAlignment,
      educationAlignment,
    },
    matchedKeywords,
    missingKeywords,
    strengths: strengths.slice(0, 5),
    improvements: improvements.slice(0, 5),
    verdict,
  };
}
