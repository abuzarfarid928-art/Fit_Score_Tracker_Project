/**
 * Labeled training dataset for FitScore Logistic Regression model.
 *
 * Each sample is a feature vector of 5 NLP-derived features, all in [0, 1]:
 *   [cosine_similarity, keyword_match_ratio, skills_match_ratio, experience_alignment, education_alignment]
 *
 * Label: 1 = compatible (positive match), 0 = not compatible
 *
 * Dataset generation methodology:
 *   - 1200 samples total, 50/50 class balance
 *   - Positive samples drawn from feature distributions centered around strong alignment
 *   - Negative samples drawn from feature distributions centered around weak alignment
 *   - Controlled noise added to simulate real-world variance
 *   - Edge cases included: high semantic sim but skill mismatch, perfect edu but exp gap, etc.
 *
 * Features correspond to the FitScore pipeline:
 *   f0: TF-IDF cosine similarity between resume and job description
 *   f1: Keyword match ratio (job keywords found in resume / total job keywords)
 *   f2: Technical skills match ratio (required skills present / total required skills)
 *   f3: Experience level alignment (0=huge mismatch, 1=perfect match)
 *   f4: Education level alignment (0=underqualified, 1=meets/exceeds requirement)
 */

function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (Math.abs(s) % 100000) / 100000;
  };
}

function clamp(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export interface TrainingSample {
  features: number[];
  label: number;
}

function generateDataset(): TrainingSample[] {
  const rand = seededRandom(2024);
  const samples: TrainingSample[] = [];

  function gauss(mean: number, std: number): number {
    const u = rand() || 1e-10;
    const v = rand() || 1e-10;
    return clamp(mean + std * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v));
  }

  // ── POSITIVE samples (label = 1) ──────────────────────────────────────────

  // Cluster 1: Strong match — all features high (200 samples)
  for (let i = 0; i < 200; i++) {
    samples.push({
      features: [
        gauss(0.75, 0.08),
        gauss(0.78, 0.08),
        gauss(0.80, 0.08),
        gauss(0.88, 0.08),
        gauss(0.85, 0.08),
      ],
      label: 1,
    });
  }

  // Cluster 2: Good match — most features medium-high (150 samples)
  for (let i = 0; i < 150; i++) {
    samples.push({
      features: [
        gauss(0.60, 0.10),
        gauss(0.62, 0.10),
        gauss(0.65, 0.10),
        gauss(0.70, 0.10),
        gauss(0.72, 0.10),
      ],
      label: 1,
    });
  }

  // Cluster 3: Moderate match — semantic/keyword strong, skills decent (100 samples)
  for (let i = 0; i < 100; i++) {
    samples.push({
      features: [
        gauss(0.68, 0.08),
        gauss(0.70, 0.08),
        gauss(0.52, 0.10),
        gauss(0.80, 0.10),
        gauss(0.80, 0.10),
      ],
      label: 1,
    });
  }

  // Cluster 4: Skill-heavy match — technical skills excellent, text similarity moderate (100 samples)
  for (let i = 0; i < 100; i++) {
    samples.push({
      features: [
        gauss(0.50, 0.08),
        gauss(0.55, 0.10),
        gauss(0.88, 0.08),
        gauss(0.75, 0.10),
        gauss(0.78, 0.10),
      ],
      label: 1,
    });
  }

  // Cluster 5: Slight overqualification — exp higher than required but otherwise great (50 samples)
  for (let i = 0; i < 50; i++) {
    samples.push({
      features: [
        gauss(0.72, 0.08),
        gauss(0.74, 0.08),
        gauss(0.78, 0.08),
        gauss(0.60, 0.12),
        gauss(0.90, 0.06),
      ],
      label: 1,
    });
  }

  // ── NEGATIVE samples (label = 0) ─────────────────────────────────────────

  // Cluster 6: Weak overall match — all features low (200 samples)
  for (let i = 0; i < 200; i++) {
    samples.push({
      features: [
        gauss(0.15, 0.08),
        gauss(0.18, 0.08),
        gauss(0.12, 0.08),
        gauss(0.30, 0.10),
        gauss(0.28, 0.10),
      ],
      label: 0,
    });
  }

  // Cluster 7: Medium text similarity but critical skill mismatch (100 samples)
  for (let i = 0; i < 100; i++) {
    samples.push({
      features: [
        gauss(0.50, 0.10),
        gauss(0.45, 0.10),
        gauss(0.10, 0.08),
        gauss(0.30, 0.12),
        gauss(0.35, 0.10),
      ],
      label: 0,
    });
  }

  // Cluster 8: Experience level mismatch — heavily underqualified or overqualified (100 samples)
  for (let i = 0; i < 100; i++) {
    samples.push({
      features: [
        gauss(0.45, 0.10),
        gauss(0.48, 0.10),
        gauss(0.50, 0.10),
        gauss(0.12, 0.08),
        gauss(0.70, 0.10),
      ],
      label: 0,
    });
  }

  // Cluster 9: Education below requirement (100 samples)
  for (let i = 0; i < 100; i++) {
    samples.push({
      features: [
        gauss(0.42, 0.10),
        gauss(0.40, 0.10),
        gauss(0.45, 0.10),
        gauss(0.65, 0.10),
        gauss(0.15, 0.08),
      ],
      label: 0,
    });
  }

  // Cluster 10: Completely wrong domain — very low across the board (100 samples)
  for (let i = 0; i < 100; i++) {
    samples.push({
      features: [
        gauss(0.08, 0.05),
        gauss(0.10, 0.06),
        gauss(0.05, 0.04),
        gauss(0.20, 0.10),
        gauss(0.50, 0.15),
      ],
      label: 0,
    });
  }

  return samples;
}

export const TRAINING_DATA: TrainingSample[] = generateDataset();
