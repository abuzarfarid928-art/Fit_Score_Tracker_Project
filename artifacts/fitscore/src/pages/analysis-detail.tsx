import { Shell } from "@/components/layout/shell";
import { useGetAnalysis, getGetAnalysisQueryKey } from "@workspace/api-client-react";
import { useParams, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ScoreDisplay } from "@/components/score-display";
import { KeywordChips } from "@/components/keyword-chips";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { ArrowLeft, Calendar, Briefcase, Lightbulb, Target } from "lucide-react";

export default function AnalysisDetail() {
  const params = useParams();
  const id = parseInt(params.id || "0", 10);

  const { data, isLoading, isError } = useGetAnalysis(id, { 
    query: { 
      enabled: !!id, 
      queryKey: getGetAnalysisQueryKey(id) 
    } 
  });

  if (isLoading) {
    return (
      <Shell>
        <div className="p-10 max-w-5xl mx-auto space-y-8 w-full">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-12 w-64" />
          <div className="grid lg:grid-cols-[1fr_400px] gap-8">
            <Skeleton className="h-[500px]" />
            <Skeleton className="h-[500px]" />
          </div>
        </div>
      </Shell>
    );
  }

  if (isError || !data) {
    return (
      <Shell>
        <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
          <h2 className="text-2xl font-bold mb-2">Analysis Not Found</h2>
          <p className="text-muted-foreground mb-6">We couldn't load the details for this analysis record.</p>
          <Link href="/history">
            <Button variant="outline">Back to History</Button>
          </Link>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="flex-1 overflow-y-auto bg-muted/10">
        <div className="max-w-5xl mx-auto p-6 md:p-10 space-y-8">
          
          <div>
            <Link href="/history" className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-foreground mb-6 transition-colors group">
              <ArrowLeft className="w-4 h-4 mr-2 transition-transform group-hover:-translate-x-1" />
              Back to History
            </Link>
            
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground flex items-center gap-3">
                  <Briefcase className="w-8 h-8 text-primary" />
                  {data.jobTitle || "Untitled Role"}
                </h1>
                <div className="flex items-center gap-2 mt-3 text-muted-foreground text-sm font-medium">
                  <Calendar className="w-4 h-4" />
                  {format(new Date(data.createdAt), "MMMM d, yyyy 'at' h:mm a")}
                </div>
              </div>
              <div className="flex items-center gap-3 bg-card px-4 py-2 rounded-lg border border-border shadow-sm">
                <span className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Verdict:</span>
                <span className="font-bold text-foreground text-lg">{data.verdict}</span>
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-[1fr_400px] gap-8 items-start">
            <div className="space-y-8">
              <Card className="border-border shadow-md overflow-hidden">
                <div className="h-1.5 w-full bg-gradient-to-r from-primary to-blue-400" />
                <CardHeader className="bg-muted/30 border-b border-border/50">
                  <CardTitle>Score Breakdown</CardTitle>
                </CardHeader>
                <CardContent className="pt-8 pb-10">
                  <ScoreDisplay scores={data.scores} animate={false} />
                </CardContent>
              </Card>

              <div className="grid sm:grid-cols-2 gap-6">
                <Card className="border-emerald-200/50 bg-emerald-50/30 dark:border-emerald-900/30 dark:bg-emerald-900/10">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-emerald-700 dark:text-emerald-400 flex items-center gap-2 text-base">
                      <Target className="w-4 h-4" />
                      Strengths
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3">
                      {data.strengths.map((strength, i) => (
                        <li key={i} className="flex gap-2 text-sm text-foreground">
                          <span className="text-emerald-500 mt-0.5">•</span>
                          {strength}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>

                <Card className="border-rose-200/50 bg-rose-50/30 dark:border-rose-900/30 dark:bg-rose-900/10">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-rose-700 dark:text-rose-400 flex items-center gap-2 text-base">
                      <Lightbulb className="w-4 h-4" />
                      Areas to Improve
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3">
                      {data.improvements.map((improvement, i) => (
                        <li key={i} className="flex gap-2 text-sm text-foreground">
                          <span className="text-rose-500 mt-0.5">•</span>
                          {improvement}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </div>
              
              <Card className="border-border shadow-sm">
                <CardHeader>
                  <CardTitle>Resume Snippet</CardTitle>
                  <CardDescription>First few lines of the analyzed resume</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="bg-muted/50 rounded-md p-4 font-mono text-sm text-muted-foreground whitespace-pre-wrap">
                    {data.resumeSnippet}...
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-8 sticky top-6">
              <Card className="border-border shadow-sm">
                <CardHeader>
                  <CardTitle>Keyword Analysis</CardTitle>
                  <CardDescription>
                    ATS keyword optimization check.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <KeywordChips 
                    matchedKeywords={data.matchedKeywords}
                    missingKeywords={data.missingKeywords}
                  />
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </Shell>
  );
}