import { pgTable, serial, text, real, integer, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const analysesTable = pgTable("analyses", {
  id: serial("id").primaryKey(),
  jobTitle: text("job_title"),
  resumeText: text("resume_text").notNull(),
  jobDescription: text("job_description").notNull(),
  resumeSnippet: text("resume_snippet").notNull(),
  overallScore: real("overall_score").notNull(),
  semanticSimilarity: real("semantic_similarity").notNull(),
  keywordMatch: real("keyword_match").notNull(),
  skillsMatch: real("skills_match").notNull(),
  experienceAlignment: real("experience_alignment").notNull(),
  educationAlignment: real("education_alignment").notNull(),
  verdict: text("verdict").notNull(),
  matchedKeywords: jsonb("matched_keywords").notNull(),
  missingKeywords: jsonb("missing_keywords").notNull(),
  strengths: jsonb("strengths").notNull(),
  improvements: jsonb("improvements").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAnalysisSchema = createInsertSchema(analysesTable).omit({ id: true, createdAt: true });
export type InsertAnalysis = z.infer<typeof insertAnalysisSchema>;
export type Analysis = typeof analysesTable.$inferSelect;
