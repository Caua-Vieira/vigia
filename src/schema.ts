import { z } from "zod";

export const SEVERITIES = ["critical", "high", "medium", "low", "info"] as const;
export const CATEGORIES = [
  "bug",
  "security",
  "injection",
  "authz",
  "secrets",
  "performance",
  "maintainability",
  "improvement",
] as const;

export const FindingSchema = z.object({
  severity: z.enum(SEVERITIES),
  category: z.enum(CATEGORIES),
  title: z.string().min(1).max(200),
  file: z.string().min(1),
  line: z.number().int().positive().optional(),
  evidence: z.string().min(1),
  explanation: z.string().min(1),
  suggestedFix: z.string().optional(),
  confidence: z.number().min(0).max(1),
});

export const ReviewResultSchema = z.object({
  summary: z.string(),
  findings: z.array(FindingSchema),
});

export type Finding = z.infer<typeof FindingSchema>;
export type ReviewResult = z.infer<typeof ReviewResultSchema>;

/** JSON Schema entregue ao Claude como input_schema da ferramenta report_findings. */
export const reportFindingsInputSchema = {
  type: "object",
  properties: {
    summary: {
      type: "string",
      description: "Resumo curto (2-4 frases) do que foi revisado e do risco geral.",
    },
    findings: {
      type: "array",
      items: {
        type: "object",
        properties: {
          severity: { type: "string", enum: [...SEVERITIES] },
          category: { type: "string", enum: [...CATEGORIES] },
          title: { type: "string" },
          file: { type: "string", description: "Caminho do arquivo como aparece no diff." },
          line: { type: "integer", description: "Linha no arquivo novo, se souber." },
          evidence: {
            type: "string",
            description: "Trecho do código que sustenta o achado.",
          },
          explanation: { type: "string", description: "Por que isso é um problema e como explorar/reproduzir." },
          suggestedFix: { type: "string" },
          confidence: {
            type: "number",
            description: "0 a 1. Use valores baixos quando faltar contexto.",
          },
        },
        required: ["severity", "category", "title", "file", "evidence", "explanation", "confidence"],
      },
    },
  },
  required: ["summary", "findings"],
} as const;
