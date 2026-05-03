import { MatchedKeyword } from "@workspace/api-client-react/src/generated/api.schemas";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface KeywordChipsProps {
  matchedKeywords: MatchedKeyword[];
  missingKeywords: string[];
}

export function KeywordChips({ matchedKeywords, missingKeywords }: KeywordChipsProps) {
  // Sort matched by importance (high first) then alphabetically
  const importanceOrder = { high: 0, medium: 1, low: 2 };
  const sortedMatched = [...matchedKeywords].sort((a, b) => {
    if (importanceOrder[a.importance] !== importanceOrder[b.importance]) {
      return importanceOrder[a.importance] - importanceOrder[b.importance];
    }
    return a.keyword.localeCompare(b.keyword);
  });

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-widest mb-3 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          Matched Keywords
        </h3>
        <div className="flex flex-wrap gap-2">
          {sortedMatched.length > 0 ? (
            sortedMatched.map((k, i) => (
              <Badge 
                key={k.keyword}
                variant="outline"
                className={cn(
                  "px-2.5 py-1 text-sm font-medium animate-in zoom-in fill-mode-both border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-900/20 dark:text-emerald-300",
                  k.importance === "high" && "border-emerald-300 bg-emerald-100 dark:bg-emerald-900/40"
                )}
                style={{ animationDelay: `${100 + i * 20}ms` }}
              >
                {k.keyword}
                {k.importance === "high" && (
                  <span className="ml-1.5 w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                )}
              </Badge>
            ))
          ) : (
            <span className="text-sm text-muted-foreground">No critical keywords matched.</span>
          )}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-widest mb-3 flex items-center gap-2">
          <XCircle className="w-4 h-4 text-rose-500" />
          Missing Keywords
        </h3>
        <div className="flex flex-wrap gap-2">
          {missingKeywords.length > 0 ? (
            missingKeywords.map((k, i) => (
              <Badge 
                key={k}
                variant="outline"
                className="px-2.5 py-1 text-sm font-medium animate-in zoom-in fill-mode-both border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/50 dark:bg-rose-900/20 dark:text-rose-300"
                style={{ animationDelay: `${300 + i * 20}ms` }}
              >
                {k}
              </Badge>
            ))
          ) : (
            <span className="text-sm text-muted-foreground">Excellent! No major keywords missing.</span>
          )}
        </div>
      </div>
    </div>
  );
}