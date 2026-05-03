import { useState, useRef } from "react";
import { Shell } from "@/components/layout/shell";
import { useAnalyzeResume } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ScoreDisplay } from "@/components/score-display";
import { KeywordChips } from "@/components/keyword-chips";
import { FileText, Briefcase, ChevronRight, Loader2, ArrowRight, Lightbulb, Target } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Home() {
  const [resumeText, setResumeText] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  
  const { toast } = useToast();
  const analyzeMutation = useAnalyzeResume();
  const resultRef = useRef<HTMLDivElement>(null);

  const handleAnalyze = () => {
    if (!resumeText.trim() || !jobDescription.trim()) {
      toast({
        title: "Missing Information",
        description: "Please provide both your resume and the job description.",
        variant: "destructive"
      });
      return;
    }

    analyzeMutation.mutate(
      { data: { resumeText, jobDescription, jobTitle: jobTitle || undefined } },
      {
        onSuccess: () => {
          setTimeout(() => {
            resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
          }, 100);
        },
        onError: (err) => {
          toast({
            title: "Analysis Failed",
            description: err.message || "An unexpected error occurred during analysis.",
            variant: "destructive"
          });
        }
      }
    );
  };

  const isPending = analyzeMutation.isPending;
  const result = analyzeMutation.data;

  return (
    <Shell>
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto p-6 md:p-10 space-y-12">
          
          <div className="space-y-4">
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-foreground">
              Optimize your next application.
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl">
              Paste your resume and the target job description below. FitScore will analyze semantic similarity, keyword overlap, and structural alignment to predict your chance of an interview.
            </p>
          </div>

          <div className="grid lg:grid-cols-2 gap-8">
            <Card className="border-border/50 shadow-sm bg-card/50 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-primary" />
                  Your Resume
                </CardTitle>
                <CardDescription>
                  Paste the full text of your resume here.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Textarea
                  placeholder="John Doe&#10;Software Engineer&#10;&#10;Experience...&#10;Skills..."
                  className="min-h-[300px] font-mono text-sm resize-y"
                  value={resumeText}
                  onChange={(e) => setResumeText(e.target.value)}
                />
              </CardContent>
            </Card>

            <Card className="border-border/50 shadow-sm bg-card/50 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-primary" />
                  Job Description
                </CardTitle>
                <CardDescription>
                  Paste the job posting you're targeting.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="jobTitle" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Target Role (Optional)
                  </Label>
                  <Input
                    id="jobTitle"
                    placeholder="e.g. Senior Frontend Engineer"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="jobDesc" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Job Description Text
                  </Label>
                  <Textarea
                    id="jobDesc"
                    placeholder="About the role...&#10;Requirements...&#10;Responsibilities..."
                    className="min-h-[224px] font-mono text-sm resize-y"
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="flex justify-end border-b border-border/50 pb-12">
            <Button
              size="lg"
              className="w-full sm:w-auto text-base h-14 px-10 shadow-lg group relative overflow-hidden"
              onClick={handleAnalyze}
              disabled={isPending || !resumeText || !jobDescription}
            >
              {isPending ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Analyzing Match...
                </>
              ) : (
                <>
                  Generate FitScore
                  <ChevronRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
                </>
              )}
            </Button>
          </div>

          {result && (
            <div ref={resultRef} className="pt-8 pb-20 animate-in slide-in-from-bottom-8 duration-700 fade-in">
              <div className="flex items-center gap-3 mb-8">
                <div className="h-px bg-border flex-1" />
                <h2 className="text-2xl font-bold tracking-tight text-foreground whitespace-nowrap">
                  Analysis Results
                </h2>
                <div className="h-px bg-border flex-1" />
              </div>

              <div className="grid lg:grid-cols-[1fr_400px] gap-8 items-start">
                <div className="space-y-8">
                  <Card className="border-border shadow-md overflow-hidden">
                    <div className="h-1.5 w-full bg-gradient-to-r from-primary to-blue-400" />
                    <CardHeader className="bg-muted/30 border-b border-border/50">
                      <CardTitle>Score Breakdown</CardTitle>
                      <CardDescription>
                        Your compatibility parsed across 5 key dimensions.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="pt-8 pb-10">
                      <ScoreDisplay scores={result.scores} verdict={result.verdict} />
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
                          {result.strengths.map((strength, i) => (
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
                          {result.improvements.map((improvement, i) => (
                            <li key={i} className="flex gap-2 text-sm text-foreground">
                              <span className="text-rose-500 mt-0.5">•</span>
                              {improvement}
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  </div>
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
                        matchedKeywords={result.matchedKeywords}
                        missingKeywords={result.missingKeywords}
                      />
                    </CardContent>
                  </Card>
                  
                  <Card className="border-border shadow-sm bg-primary text-primary-foreground border-none">
                    <CardContent className="p-6 space-y-4">
                      <h3 className="font-semibold text-lg">Next Steps</h3>
                      <p className="text-sm text-primary-foreground/80 leading-relaxed">
                        Incorporate the missing keywords naturally into your experience bullet points. Ensure your job titles and recent roles heavily emphasize the "Areas to Improve".
                      </p>
                      <Button variant="secondary" className="w-full mt-2 group" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
                        Refine Resume
                        <ArrowRight className="w-4 h-4 ml-2 transition-transform group-hover:translate-x-1" />
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </Shell>
  );
}