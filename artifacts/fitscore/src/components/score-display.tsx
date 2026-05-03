import { AnimatedNumber } from "@/components/ui/animated-number";
import { Progress } from "@/components/ui/progress";
import { ScoreBreakdown, AnalyzeResultVerdict } from "@workspace/api-client-react/src/generated/api.schemas";
import { cn } from "@/lib/utils";

interface ScoreDisplayProps {
  scores: ScoreBreakdown;
  verdict?: AnalyzeResultVerdict | string;
  className?: string;
  animate?: boolean;
}

export function ScoreDisplay({ scores, verdict, className, animate = true }: ScoreDisplayProps) {
  const getColorClass = (score: number) => {
    if (score >= 80) return "text-emerald-600 dark:text-emerald-500";
    if (score >= 60) return "text-amber-500 dark:text-amber-400";
    return "text-rose-500 dark:text-rose-400";
  };

  const getBgColorClass = (score: number) => {
    if (score >= 80) return "bg-emerald-600 dark:bg-emerald-500";
    if (score >= 60) return "bg-amber-500 dark:bg-amber-400";
    return "bg-rose-500 dark:bg-rose-400";
  };

  const mainColorClass = getColorClass(scores.overallScore);

  return (
    <div className={cn("space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700", className)}>
      <div className="flex flex-col items-center justify-center space-y-2">
        <div className="relative">
          <svg className="w-48 h-48 transform -rotate-90">
            <circle
              cx="96"
              cy="96"
              r="88"
              className="stroke-muted"
              strokeWidth="12"
              fill="none"
            />
            <circle
              cx="96"
              cy="96"
              r="88"
              className={cn("transition-all duration-1500 ease-out", mainColorClass.replace("text-", "stroke-"))}
              strokeWidth="12"
              fill="none"
              strokeDasharray={2 * Math.PI * 88}
              strokeDashoffset={2 * Math.PI * 88 * (1 - scores.overallScore / 100)}
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            {animate ? (
              <AnimatedNumber 
                value={scores.overallScore} 
                className={cn("text-6xl font-bold tracking-tighter", mainColorClass)}
              />
            ) : (
              <span className={cn("text-6xl font-bold tracking-tighter tabular-nums", mainColorClass)}>
                {scores.overallScore}
              </span>
            )}
            <span className="text-sm font-medium text-muted-foreground uppercase tracking-widest mt-1">
              Score
            </span>
          </div>
        </div>
        {verdict && (
          <div className={cn("text-xl font-semibold mt-4", mainColorClass)}>
            {verdict} Match
          </div>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <ScoreBar label="Semantic Similarity" score={scores.semanticSimilarity} colorClass={getBgColorClass(scores.semanticSimilarity)} delay={100} animate={animate} />
        <ScoreBar label="Keyword Match" score={scores.keywordMatch} colorClass={getBgColorClass(scores.keywordMatch)} delay={200} animate={animate} />
        <ScoreBar label="Skills Overlap" score={scores.skillsMatch} colorClass={getBgColorClass(scores.skillsMatch)} delay={300} animate={animate} />
        <ScoreBar label="Experience Alignment" score={scores.experienceAlignment} colorClass={getBgColorClass(scores.experienceAlignment)} delay={400} animate={animate} />
        <ScoreBar label="Education Alignment" score={scores.educationAlignment} colorClass={getBgColorClass(scores.educationAlignment)} delay={500} animate={animate} />
      </div>
    </div>
  );
}

function ScoreBar({ label, score, colorClass, delay, animate }: { label: string, score: number, colorClass: string, delay: number, animate: boolean }) {
  return (
    <div 
      className="space-y-1.5 p-3 rounded-lg border border-border/50 bg-card shadow-sm animate-in fade-in slide-in-from-bottom-2 fill-mode-both"
      style={{ animationDelay: animate ? `${delay}ms` : '0ms' }}
    >
      <div className="flex justify-between items-center text-sm">
        <span className="font-medium text-foreground">{label}</span>
        <span className="text-muted-foreground tabular-nums font-mono text-xs">{score}%</span>
      </div>
      <Progress 
        value={score} 
        className="h-2 bg-muted overflow-hidden" 
        indicatorClassName={cn("transition-all duration-1000 ease-out", colorClass)}
      />
    </div>
  );
}