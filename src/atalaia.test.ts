import { describe, expect, it } from "vitest";
import { stripSecretFiles, truncateDiff } from "./sources/diff.js";
import { ReviewResultSchema } from "./schema.js";
import { reviewDiff, type MessagesClient } from "./agent/review.js";
import { exitCodeFor } from "./reporters/console.js";

const DIFF = `diff --git a/src/app.ts b/src/app.ts
--- a/src/app.ts
+++ b/src/app.ts
@@ -1 +1 @@
+const q = "SELECT * FROM users WHERE id = " + req.params.id;
diff --git a/.env b/.env
--- a/.env
+++ b/.env
@@ -1 +1 @@
+JWT_SECRET=super-secreto
`;

describe("diff", () => {
  it("remove arquivos de segredo do diff", () => {
    const out = stripSecretFiles(DIFF);
    expect(out).toContain("src/app.ts");
    expect(out).not.toContain("JWT_SECRET");
  });

  it("trunca diffs grandes e sinaliza", () => {
    expect(truncateDiff("abcdef", 3)).toEqual({ text: "abc", truncated: true });
    expect(truncateDiff("abc", 10)).toEqual({ text: "abc", truncated: false });
  });
});

describe("review", () => {
  it("valida a saída do modelo e o código de saída", async () => {
    const fake: MessagesClient = {
      messages: {
        create: async () =>
          ({
            content: [
              {
                type: "tool_use",
                id: "t1",
                name: "report_findings",
                input: {
                  summary: "Concatenação de SQL com input do usuário.",
                  findings: [
                    {
                      severity: "high",
                      category: "injection",
                      title: "SQL injection em /users/:id",
                      file: "src/app.ts",
                      line: 1,
                      evidence: 'const q = "SELECT ... " + req.params.id',
                      explanation: "O parâmetro entra direto na query.",
                      suggestedFix: "Use query parametrizada.",
                      confidence: 0.95,
                    },
                  ],
                },
              },
            ],
          }) as never,
      },
    };
    const result = await reviewDiff({ text: DIFF, truncated: false, description: "teste" }, { client: fake });
    expect(ReviewResultSchema.safeParse(result).success).toBe(true);
    expect(exitCodeFor(result)).toBe(1);
  });

  it("falha se o modelo não chamar a ferramenta", async () => {
    const fake: MessagesClient = {
      messages: { create: async () => ({ content: [{ type: "text", text: "ok" }] }) as never },
    };
    await expect(reviewDiff({ text: "x", truncated: false, description: "t" }, { client: fake })).rejects.toThrow();
  });
});
