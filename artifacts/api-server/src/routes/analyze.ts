import { Router } from "express";
import { db } from "@workspace/db";
import { analysesTable } from "@workspace/db";
import { AnalyzeResumeBody, ListAnalysesQueryParams, GetAnalysisParams } from "@workspace/api-zod";
import { analyzeCompatibility } from "../lib/scorer.js";
import { eq, desc, avg, count, sql } from "drizzle-orm";

const router = Router();

router.post("/analyze", async (req, res) => {
  const parsed = AnalyzeResumeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "ValidationError", message: parsed.error.message });
    return;
  }

  const { resumeText, jobDescription, jobTitle } = parsed.data;

  if (resumeText.trim().length < 50) {
    res.status(400).json({ error: "InvalidInput", message: "Resume text is too short" });
    return;
  }
  if (jobDescription.trim().length < 30) {
    res.status(400).json({ error: "InvalidInput", message: "Job description is too short" });
    return;
  }

  const result = analyzeCompatibility(resumeText, jobDescription);

  const resumeSnippet = resumeText.trim().slice(0, 200).replace(/\s+/g, " ");

  const [inserted] = await db
    .insert(analysesTable)
    .values({
      jobTitle: jobTitle ?? null,
      resumeText,
      jobDescription,
      resumeSnippet,
      overallScore: result.scores.overallScore,
      semanticSimilarity: result.scores.semanticSimilarity,
      keywordMatch: result.scores.keywordMatch,
      skillsMatch: result.scores.skillsMatch,
      experienceAlignment: result.scores.experienceAlignment,
      educationAlignment: result.scores.educationAlignment,
      verdict: result.verdict,
      matchedKeywords: result.matchedKeywords as unknown as typeof analysesTable.$inferInsert["matchedKeywords"],
      missingKeywords: result.missingKeywords,
      strengths: result.strengths,
      improvements: result.improvements,
    })
    .returning();

  res.json({
    id: inserted.id,
    scores: result.scores,
    matchedKeywords: result.matchedKeywords,
    missingKeywords: result.missingKeywords,
    strengths: result.strengths,
    improvements: result.improvements,
    verdict: result.verdict,
    jobTitle: jobTitle ?? undefined,
    createdAt: inserted.createdAt.toISOString(),
  });
});

router.get("/analyses", async (req, res) => {
  const parsed = ListAnalysesQueryParams.safeParse(req.query);
  const limit = parsed.success ? (parsed.data.limit ?? 20) : 20;

  const rows = await db
    .select({
      id: analysesTable.id,
      jobTitle: analysesTable.jobTitle,
      overallScore: analysesTable.overallScore,
      verdict: analysesTable.verdict,
      resumeSnippet: analysesTable.resumeSnippet,
      semanticSimilarity: analysesTable.semanticSimilarity,
      keywordMatch: analysesTable.keywordMatch,
      skillsMatch: analysesTable.skillsMatch,
      experienceAlignment: analysesTable.experienceAlignment,
      educationAlignment: analysesTable.educationAlignment,
      matchedKeywords: analysesTable.matchedKeywords,
      missingKeywords: analysesTable.missingKeywords,
      strengths: analysesTable.strengths,
      improvements: analysesTable.improvements,
      createdAt: analysesTable.createdAt,
    })
    .from(analysesTable)
    .orderBy(desc(analysesTable.createdAt))
    .limit(limit);

  const totalResult = await db.select({ count: count() }).from(analysesTable);
  const total = totalResult[0]?.count ?? 0;

  res.json({
    analyses: rows.map((r) => ({
      ...r,
      scores: {
        overallScore: r.overallScore,
        semanticSimilarity: r.semanticSimilarity,
        keywordMatch: r.keywordMatch,
        skillsMatch: r.skillsMatch,
        experienceAlignment: r.experienceAlignment,
        educationAlignment: r.educationAlignment,
      },
      createdAt: r.createdAt.toISOString(),
    })),
    total,
  });
});

router.get("/analyses/:id", async (req, res) => {
  const parsed = GetAnalysisParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "InvalidInput", message: "Invalid ID" });
    return;
  }

  const [row] = await db
    .select()
    .from(analysesTable)
    .where(eq(analysesTable.id, parsed.data.id))
    .limit(1);

  if (!row) {
    res.status(404).json({ error: "NotFound", message: "Analysis not found" });
    return;
  }

  res.json({
    id: row.id,
    jobTitle: row.jobTitle,
    overallScore: row.overallScore,
    verdict: row.verdict,
    resumeSnippet: row.resumeSnippet,
    scores: {
      overallScore: row.overallScore,
      semanticSimilarity: row.semanticSimilarity,
      keywordMatch: row.keywordMatch,
      skillsMatch: row.skillsMatch,
      experienceAlignment: row.experienceAlignment,
      educationAlignment: row.educationAlignment,
    },
    matchedKeywords: row.matchedKeywords,
    missingKeywords: row.missingKeywords,
    strengths: row.strengths,
    improvements: row.improvements,
    createdAt: row.createdAt.toISOString(),
  });
});

router.get("/stats", async (req, res) => {
  const totalResult = await db.select({ count: count() }).from(analysesTable);
  const total = totalResult[0]?.count ?? 0;

  if (total === 0) {
    res.json({
      totalAnalyses: 0,
      averageScore: 0,
      scoreDistribution: { excellent: 0, good: 0, fair: 0, poor: 0 },
      averageBreakdown: {
        overallScore: 0,
        semanticSimilarity: 0,
        keywordMatch: 0,
        skillsMatch: 0,
        experienceAlignment: 0,
        educationAlignment: 0,
      },
    });
    return;
  }

  const avgResult = await db
    .select({
      avgScore: avg(analysesTable.overallScore),
      avgSemantic: avg(analysesTable.semanticSimilarity),
      avgKeyword: avg(analysesTable.keywordMatch),
      avgSkills: avg(analysesTable.skillsMatch),
      avgExp: avg(analysesTable.experienceAlignment),
      avgEdu: avg(analysesTable.educationAlignment),
    })
    .from(analysesTable);

  const distResult = await db
    .select({
      excellent: sql<number>`count(*) filter (where ${analysesTable.verdict} = 'Excellent')`,
      good: sql<number>`count(*) filter (where ${analysesTable.verdict} = 'Good')`,
      fair: sql<number>`count(*) filter (where ${analysesTable.verdict} = 'Fair')`,
      poor: sql<number>`count(*) filter (where ${analysesTable.verdict} = 'Poor')`,
    })
    .from(analysesTable);

  const a = avgResult[0];
  const d = distResult[0];

  res.json({
    totalAnalyses: total,
    averageScore: Math.round(Number(a?.avgScore ?? 0)),
    scoreDistribution: {
      excellent: Number(d?.excellent ?? 0),
      good: Number(d?.good ?? 0),
      fair: Number(d?.fair ?? 0),
      poor: Number(d?.poor ?? 0),
    },
    averageBreakdown: {
      overallScore: Math.round(Number(a?.avgScore ?? 0)),
      semanticSimilarity: Math.round(Number(a?.avgSemantic ?? 0)),
      keywordMatch: Math.round(Number(a?.avgKeyword ?? 0)),
      skillsMatch: Math.round(Number(a?.avgSkills ?? 0)),
      experienceAlignment: Math.round(Number(a?.avgExp ?? 0)),
      educationAlignment: Math.round(Number(a?.avgEdu ?? 0)),
    },
  });
});

export default router;
