import { Shell } from "@/components/layout/shell";
import { useListAnalyses, useGetStats } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Link } from "wouter";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { ChevronRight, FileText, Activity, Layers, Hash } from "lucide-react";
import { cn } from "@/lib/utils";

export default function History() {
  const { data: analysesData, isLoading: isLoadingAnalyses } = useListAnalyses({ limit: 50 }, { query: { enabled: true } });
  const { data: statsData, isLoading: isLoadingStats } = useGetStats({ query: { enabled: true } });

  const getVerdictColor = (verdict: string) => {
    switch (verdict.toLowerCase()) {
      case "excellent": return "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400";
      case "good": return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400";
      case "fair": return "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400";
      case "poor": return "bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-400";
      default: return "bg-muted text-muted-foreground";
    }
  };

  const getScoreColorClass = (score: number) => {
    if (score >= 80) return "text-emerald-600 dark:text-emerald-500";
    if (score >= 60) return "text-amber-500 dark:text-amber-400";
    return "text-rose-500 dark:text-rose-400";
  };

  return (
    <Shell>
      <div className="flex-1 overflow-y-auto bg-muted/20">
        <div className="max-w-5xl mx-auto p-6 md:p-10 space-y-8">
          
          <div className="space-y-1">
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Analysis History
            </h1>
            <p className="text-muted-foreground">
              Review your past optimization runs and track your improvement.
            </p>
          </div>

          {/* Stats Dashboard */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatsCard 
              title="Total Analyses" 
              value={statsData?.totalAnalyses} 
              icon={<Hash className="w-4 h-4 text-muted-foreground" />} 
              loading={isLoadingStats} 
            />
            <StatsCard 
              title="Average Score" 
              value={statsData?.averageScore} 
              icon={<Activity className="w-4 h-4 text-muted-foreground" />} 
              loading={isLoadingStats} 
              suffix="%"
              valueClass={statsData ? getScoreColorClass(statsData.averageScore) : undefined}
            />
            <StatsCard 
              title="Excellent Matches" 
              value={statsData?.scoreDistribution.excellent} 
              icon={<FileText className="w-4 h-4 text-muted-foreground" />} 
              loading={isLoadingStats} 
            />
            <StatsCard 
              title="Avg Keyword Match" 
              value={statsData?.averageBreakdown.keywordMatch} 
              icon={<Layers className="w-4 h-4 text-muted-foreground" />} 
              loading={isLoadingStats} 
              suffix="%"
            />
          </div>

          {/* History List */}
          <Card className="border-border/50 shadow-sm">
            <CardHeader className="border-b border-border/50 bg-card/50">
              <CardTitle>Recent Scans</CardTitle>
              <CardDescription>Your latest resume compatibility checks.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {isLoadingAnalyses ? (
                <div className="divide-y divide-border/50">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="p-6 flex items-center justify-between">
                      <div className="space-y-2">
                        <Skeleton className="h-5 w-48" />
                        <Skeleton className="h-4 w-32" />
                      </div>
                      <Skeleton className="h-10 w-16" />
                    </div>
                  ))}
                </div>
              ) : analysesData?.analyses && analysesData.analyses.length > 0 ? (
                <div className="divide-y divide-border/50">
                  {analysesData.analyses.map((record) => (
                    <Link key={record.id} href={`/analysis/${record.id}`}>
                      <div className="p-4 sm:p-6 flex items-center justify-between hover:bg-muted/50 transition-colors group cursor-pointer">
                        <div className="flex-1 min-w-0 pr-4">
                          <div className="flex items-center gap-3 mb-1.5">
                            <span className="font-semibold text-lg text-foreground truncate">
                              {record.jobTitle || "Untitled Role"}
                            </span>
                            <span className={cn("px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider", getVerdictColor(record.verdict))}>
                              {record.verdict}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-sm text-muted-foreground">
                            <span className="whitespace-nowrap">
                              {format(new Date(record.createdAt), "MMM d, yyyy 'at' h:mm a")}
                            </span>
                            <span className="w-1 h-1 rounded-full bg-border" />
                            <span className="truncate font-mono text-xs">
                              {record.resumeSnippet.substring(0, 60)}...
                            </span>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-6 shrink-0">
                          <div className="text-right">
                            <span className={cn("text-3xl font-bold tracking-tighter tabular-nums", getScoreColorClass(record.overallScore))}>
                              {record.overallScore}
                            </span>
                          </div>
                          <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-foreground transition-colors group-hover:translate-x-0.5" />
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="p-12 text-center">
                  <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                    <FileText className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-medium text-foreground mb-2">No analyses yet</h3>
                  <p className="text-muted-foreground mb-6 max-w-sm mx-auto">
                    You haven't run any resume checks. Go back to the home page to run your first compatibility analysis.
                  </p>
                  <Link href="/" className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2">
                    New Analysis
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Shell>
  );
}

function StatsCard({ 
  title, 
  value, 
  icon, 
  loading, 
  suffix = "",
  valueClass
}: { 
  title: string; 
  value?: number; 
  icon: React.ReactNode; 
  loading: boolean;
  suffix?: string;
  valueClass?: string;
}) {
  return (
    <Card className="border-border/50 shadow-sm bg-card/50 backdrop-blur-sm">
      <CardHeader className="flex flex-row items-center justify-between pb-2 p-4">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        {icon}
      </CardHeader>
      <CardContent className="p-4 pt-0">
        {loading ? (
          <Skeleton className="h-8 w-20" />
        ) : (
          <div className={cn("text-2xl font-bold tabular-nums tracking-tight", valueClass || "text-foreground")}>
            <AnimatedNumber value={value || 0} suffix={suffix} duration={1000} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}