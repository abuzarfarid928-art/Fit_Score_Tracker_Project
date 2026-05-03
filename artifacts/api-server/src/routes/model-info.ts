import { Router } from "express";
import { modelMetrics } from "../lib/scorer.js";

const router = Router();

router.get("/model-info", (_req, res) => {
  if (!modelMetrics) {
    res.status(503).json({ error: "ModelNotReady", message: "Model has not been trained yet" });
    return;
  }

  res.json({
    algorithm: "Logistic Regression (Binary Classification)",
    regularization: "L2 (Ridge)",
    optimizer: "Batch Gradient Descent",
    hyperparameters: {
      learningRate: 0.1,
      epochs: 1000,
      lambda: 0.01,
      testSplit: 0.2,
    },
    trainingDataset: {
      totalSamples: modelMetrics.trainSamples + modelMetrics.testSamples,
      trainSamples: modelMetrics.trainSamples,
      testSamples: modelMetrics.testSamples,
      features: [
        "TF-IDF cosine similarity between resume and job description",
        "Keyword match ratio (job keywords found in resume)",
        "Technical skills match ratio (required skills present in resume)",
        "Experience level alignment (0=mismatch, 1=perfect)",
        "Education level alignment (0=underqualified, 1=meets/exceeds)",
      ],
    },
    evaluation: {
      accuracy: modelMetrics.accuracy,
      precision: modelMetrics.precision,
      recall: modelMetrics.recall,
      f1Score: modelMetrics.f1Score,
      rocAuc: modelMetrics.rocAuc,
      finalLoss: modelMetrics.finalLoss,
    },
    featureWeights: modelMetrics.featureWeights,
    scoring: "FitScore = predicted_probability × 100 (Logistic Regression output scaled to 0–100)",
  });
});

export default router;
