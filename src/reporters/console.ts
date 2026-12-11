import { SEVERITIES, type ReviewResult } from "../schema.js";

const ORDER = new Map<string, number>(SEVERITIES.map((s, i) => [s, i]));

export function formatConsole(result: ReviewResult): string {
  const lines: string[] = [];
  lines.push(`Resumo: ${result.summary}`, "");
  if (result.findings.length === 0) {
    lines.push("Nenhum achado.");
    return lines.join("\n");
  }
  const sorted = [...result.findings].sort(
    (a, b) => (ORDER.get(a.severity) ?? 99) - (ORDER.get(b.severity) ?? 99),
  );
  for (const f of sorted) {
    const where = f.line ? `${f.file}:${f.line}` : f.file;
    lines.push(`[${f.severity.toUpperCase()}] ${f.title} (${f.category}, confiança ${Math.round(f.confidence * 100)}%)`);
    lines.push(`  ${where}`);
    lines.push(`  Evidência: ${f.evidence.split("\n")[0]}`);
    lines.push(`  ${f.explanation}`);
    if (f.suggestedFix) lines.push(`  Correção sugerida: ${f.suggestedFix}`);
    lines.push("");
  }
  return lines.join("\n");
}

/** Código de saída para CI: 1 se houver achado high/critical com confiança razoável. */
export function exitCodeFor(result: ReviewResult, minConfidence = 0.5): number {
  return result.findings.some(
    (f) => (f.severity === "critical" || f.severity === "high") && f.confidence >= minConfidence,
  )
    ? 1
    : 0;
}
