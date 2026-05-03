/**
 * Logistic Regression Classifier
 *
 * Implements binary logistic regression from scratch:
 *  - Feature standardization (z-score normalization)
 *  - Sigmoid activation
 *  - Batch gradient descent
 *  - L2 (Ridge) regularization
 *  - Evaluation: Accuracy, Precision, Recall, F1-Score, ROC-AUC
 */

export interface ModelMetrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  rocAuc: number;
  trainSamples: number;
  testSamples: number;
  epochs: number;
  finalLoss: number;
  featureWeights: { name: string; weight: number; coefficient: number }[];
}

export interface TrainOptions {
  learningRate?: number;
  epochs?: number;
  lambda?: number;
  testSplit?: number;
}

function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-z));
}

function dot(weights: number[], features: number[]): number {
  let sum = 0;
  for (let i = 0; i < weights.length; i++) {
    sum += weights[i] * features[i];
  }
  return sum;
}

function binaryCrossEntropy(y: number, p: number): number {
  const eps = 1e-9;
  return -(y * Math.log(p + eps) + (1 - y) * Math.log(1 - p + eps));
}

function shuffleWithSeed(
  data: { features: number[]; label: number }[],
  seed: number
): { features: number[]; label: number }[] {
  const arr = [...data];
  let s = seed;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    const j = Math.abs(s) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export class LogisticRegressionModel {
  private weights: number[] = [];
  private bias = 0;
  private means: number[] = [];
  private stds: number[] = [];
  private featureNames: string[] = [];
  private numFeatures = 0;
  private trained = false;

  constructor(featureNames: string[]) {
    this.featureNames = featureNames;
    this.numFeatures = featureNames.length;
    this.weights = new Array(this.numFeatures).fill(0);
    this.bias = 0;
  }

  private standardize(data: { features: number[]; label: number }[]): { features: number[]; label: number }[] {
    const n = data.length;
    this.means = new Array(this.numFeatures).fill(0);
    this.stds = new Array(this.numFeatures).fill(0);

    for (const { features } of data) {
      for (let j = 0; j < this.numFeatures; j++) {
        this.means[j] += features[j] / n;
      }
    }
    for (const { features } of data) {
      for (let j = 0; j < this.numFeatures; j++) {
        this.stds[j] += Math.pow(features[j] - this.means[j], 2) / n;
      }
    }
    for (let j = 0; j < this.numFeatures; j++) {
      this.stds[j] = Math.sqrt(this.stds[j]) || 1;
    }

    return data.map(({ features, label }) => ({
      features: features.map((v, j) => (v - this.means[j]) / this.stds[j]),
      label,
    }));
  }

  private standardizeFeatures(features: number[]): number[] {
    return features.map((v, j) => (v - this.means[j]) / this.stds[j]);
  }

  train(
    rawData: { features: number[]; label: number }[],
    options: TrainOptions = {}
  ): ModelMetrics {
    const lr = options.learningRate ?? 0.1;
    const epochs = options.epochs ?? 1000;
    const lambda = options.lambda ?? 0.01;
    const testSplit = options.testSplit ?? 0.2;

    const shuffled = shuffleWithSeed(rawData, 42);
    const splitIdx = Math.floor(shuffled.length * (1 - testSplit));
    const trainRaw = shuffled.slice(0, splitIdx);
    const testRaw = shuffled.slice(splitIdx);

    const trainData = this.standardize(trainRaw);
    const testData = testRaw.map(({ features, label }) => ({
      features: this.standardizeFeatures(features),
      label,
    }));

    this.weights = new Array(this.numFeatures).fill(0);
    this.bias = 0;

    let finalLoss = 0;

    for (let epoch = 0; epoch < epochs; epoch++) {
      const gradW = new Array(this.numFeatures).fill(0);
      let gradB = 0;
      let loss = 0;

      for (const { features, label } of trainData) {
        const z = dot(this.weights, features) + this.bias;
        const pred = sigmoid(z);
        const error = pred - label;
        loss += binaryCrossEntropy(label, pred);
        for (let j = 0; j < this.numFeatures; j++) {
          gradW[j] += error * features[j];
        }
        gradB += error;
      }

      const m = trainData.length;
      for (let j = 0; j < this.numFeatures; j++) {
        this.weights[j] -= lr * (gradW[j] / m + (lambda / m) * this.weights[j]);
      }
      this.bias -= lr * (gradB / m);
      finalLoss = loss / m;
    }

    this.trained = true;

    return this.evaluate(testData, {
      trainSamples: trainData.length,
      testSamples: testData.length,
      epochs,
      finalLoss,
    });
  }

  private evaluate(
    testData: { features: number[]; label: number }[],
    meta: { trainSamples: number; testSamples: number; epochs: number; finalLoss: number }
  ): ModelMetrics {
    const probs = testData.map(({ features }) => {
      const z = dot(this.weights, features) + this.bias;
      return sigmoid(z);
    });

    const threshold = 0.5;
    let tp = 0, tn = 0, fp = 0, fn = 0;

    for (let i = 0; i < testData.length; i++) {
      const pred = probs[i] >= threshold ? 1 : 0;
      const actual = testData[i].label;
      if (pred === 1 && actual === 1) tp++;
      else if (pred === 1 && actual === 0) fp++;
      else if (pred === 0 && actual === 1) fn++;
      else tn++;
    }

    const accuracy = (tp + tn) / testData.length;
    const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
    const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
    const f1Score = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;

    const rocAuc = this.computeRocAuc(testData.map((d) => d.label), probs);

    const featureWeights = this.featureNames.map((name, j) => ({
      name,
      weight: this.weights[j],
      coefficient: this.weights[j] / this.stds[j],
    }));

    return {
      accuracy: Math.round(accuracy * 10000) / 100,
      precision: Math.round(precision * 10000) / 100,
      recall: Math.round(recall * 10000) / 100,
      f1Score: Math.round(f1Score * 10000) / 100,
      rocAuc: Math.round(rocAuc * 10000) / 100,
      trainSamples: meta.trainSamples,
      testSamples: meta.testSamples,
      epochs: meta.epochs,
      finalLoss: Math.round(meta.finalLoss * 10000) / 10000,
      featureWeights,
    };
  }

  private computeRocAuc(labels: number[], probs: number[]): number {
    const pairs = labels.map((label, i) => ({ label, prob: probs[i] }));
    pairs.sort((a, b) => b.prob - a.prob);

    const totalPos = labels.filter((l) => l === 1).length;
    const totalNeg = labels.length - totalPos;

    if (totalPos === 0 || totalNeg === 0) return 0.5;

    let auc = 0;
    let tp = 0, fp = 0;
    let prevTp = 0, prevFp = 0;

    for (const { label } of pairs) {
      if (label === 1) tp++;
      else fp++;

      if (fp !== prevFp) {
        const tpr = tp / totalPos;
        const prevTpr = prevTp / totalPos;
        const fprDelta = (fp - prevFp) / totalNeg;
        auc += ((tpr + prevTpr) / 2) * fprDelta;
        prevTp = tp;
        prevFp = fp;
      }
    }

    const finalTpr = tp / totalPos;
    const prevTpr = prevTp / totalPos;
    const fprDelta = (fp - prevFp) / totalNeg;
    auc += ((finalTpr + prevTpr) / 2) * fprDelta;

    return auc;
  }

  predict(rawFeatures: number[]): { probability: number; label: number } {
    if (!this.trained) throw new Error("Model not trained");
    const features = this.standardizeFeatures(rawFeatures);
    const z = dot(this.weights, features) + this.bias;
    const probability = sigmoid(z);
    return { probability, label: probability >= 0.5 ? 1 : 0 };
  }
}
