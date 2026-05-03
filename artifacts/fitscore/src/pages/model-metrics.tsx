import { useGetModelInfo } from "@workspace/api-client-react";
import { Shell } from "@/components/layout/shell";
import { Skeleton } from "@/components/ui/skeleton";

function MetricCard({ label, value, description, highlight }: { label: string; value: string; description?: string; highlight?: boolean }) {
  return (
    <div className={`rounded-lg border p-5 flex flex-col gap-1 ${highlight ? "border-primary/40 bg-primary/5" : "border-border bg-card"}`}>
      <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{label}</span>
      <span className={`text-3xl font-bold tabular-nums ${highlight ? "text-primary" : "text-foreground"}`}>{value}</span>
      {description && <span className="text-xs text-muted-foreground mt-1">{description}</span>}
    </div>
  );
}

function BarRow({ name, weight, maxWeight }: { name: string; weight: number; maxWeight: number }) {
  const pct = Math.abs(weight) / maxWeight;
  const formatted = name.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  return (
    <div className="flex items-center gap-4">
      <span className="w-52 shrink-0 text-sm text-muted-foreground font-mono">{formatted}</span>
      <div className="flex-1 bg-muted rounded-full h-3 overflow-hidden">
        <div
          className="h-3 rounded-full bg-primary transition-all duration-700"
          style={{ width: `${Math.round(pct * 100)}%` }}
        />
      </div>
      <span className="w-16 text-right text-sm font-semibold tabular-nums text-foreground">{weight.toFixed(4)}</span>
    </div>
  );
}

export default function ModelMetrics() {
  const { data, isLoading, isError } = useGetModelInfo();

  if (isLoading) {
    return (
      <Shell>
        <div className="p-8 max-w-4xl mx-auto w-full space-y-6">
          <Skeleton className="h-10 w-64" />
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-28" />)}
          </div>
          <Skeleton className="h-64" />
        </div>
      </Shell>
    );
  }

  if (isError || !data) {
    return (
      <Shell>
        <div className="p-8 flex items-center justify-center text-muted-foreground">
          Model information unavailable.
        </div>
      </Shell>
    );
  }

  const maxWeight = Math.max(...data.featureWeights.map((f) => Math.abs(f.weight)));

  return (
    <Shell>
      <div className="p-8 max-w-4xl mx-auto w-full space-y-10">

        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Model Report</h1>
          <p className="text-muted-foreground mt-1">
            {data.algorithm} &mdash; trained and evaluated on {data.trainingDataset.totalSamples.toLocaleString()} labeled resume-job pairs.
          </p>
        </div>

        {/* Configuration strip */}
        <div className="rounded-lg border border-border bg-card p-5 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <span className="block text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-1">Regularization</span>
            <span className="font-medium text-foreground">{data.regularization}</span>
          </div>
          <div>
            <span className="block text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-1">Optimizer</span>
            <span className="font-medium text-foreground">{data.optimizer}</span>
          </div>
          <div>
            <span className="block text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-1">Epochs</span>
            <span className="font-medium text-foreground">{data.hyperparameters.epochs.toLocaleString()}</span>
          </div>
          <div>
            <span className="block text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-1">Learning Rate / &lambda;</span>
            <span className="font-medium text-foreground">{data.hyperparameters.learningRate} / {data.hyperparameters.lambda}</span>
          </div>
        </div>

        {/* Dataset */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-foreground">Training Dataset</h2>
          <div className="grid grid-cols-3 gap-4">
            <MetricCard label="Total Samples" value={data.trainingDataset.totalSamples.toLocaleString()} description="Labeled resume-job pairs" />
            <MetricCard label="Train Split" value={data.trainingDataset.trainSamples.toLocaleString()} description="80% used for training" />
            <MetricCard label="Test Split" value={data.trainingDataset.testSamples.toLocaleString()} description="20% held out for evaluation" />
          </div>
          <div className="rounded-lg border border-border bg-card p-5 space-y-2">
            <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Input Features</span>
            <ul className="mt-2 space-y-1.5">
              {data.trainingDataset.features.map((f, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-foreground">
                  <span className="mt-0.5 w-5 h-5 rounded-full bg-primary/15 text-primary text-xs font-bold flex items-center justify-center shrink-0">{i + 1}</span>
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Evaluation Metrics */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-foreground">Evaluation Metrics (Test Set)</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <MetricCard label="Accuracy" value={`${data.evaluation.accuracy}%`} description="Overall correct classifications" highlight />
            <MetricCard label="Precision" value={`${data.evaluation.precision}%`} description="True positives / all positive predictions" />
            <MetricCard label="Recall" value={`${data.evaluation.recall}%`} description="True positives / all actual positives" />
            <MetricCard label="F1-Score" value={`${data.evaluation.f1Score}%`} description="Harmonic mean of precision and recall" />
            <MetricCard label="ROC-AUC" value={`${data.evaluation.rocAuc}%`} description="Area under the ROC curve" highlight />
            <MetricCard label="Final Loss" value={data.evaluation.finalLoss.toFixed(4)} description="Binary cross-entropy (training)" />
          </div>
        </section>

        {/* Feature Weights */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-foreground">Learned Feature Weights</h2>
          <p className="text-sm text-muted-foreground">
            Logistic regression coefficients after {data.hyperparameters.epochs.toLocaleString()} epochs. Larger weights indicate stronger influence on the compatibility prediction.
          </p>
          <div className="rounded-lg border border-border bg-card p-6 space-y-4">
            {[...data.featureWeights]
              .sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight))
              .map((fw) => (
                <BarRow key={fw.name} name={fw.name} weight={fw.weight} maxWeight={maxWeight} />
              ))}
          </div>
        </section>

        {/* Scoring explanation */}
        <section className="rounded-lg border border-border bg-card p-5 space-y-2">
          <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Scoring Formula</span>
          <p className="text-sm text-foreground mt-2">{data.scoring}</p>
          <p className="text-xs text-muted-foreground">
            The sigmoid output P(&hat;y&nbsp;=&nbsp;1 | X) from the logistic regression classifier is multiplied by 100 to produce the FitScore displayed to users.
            Thresholds: &ge;75 = Excellent, &ge;55 = Good, &ge;35 = Fair, &lt;35 = Poor.
          </p>
        </section>

      </div>
    </Shell>
  );
}
