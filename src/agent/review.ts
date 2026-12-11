import Anthropic from "@anthropic-ai/sdk";
import { ReviewResultSchema, reportFindingsInputSchema, type ReviewResult } from "../schema.js";
import { SYSTEM_PROMPT, buildUserMessage } from "./prompt.js";
import type { DiffInput } from "../sources/diff.js";

export const DEFAULT_MODEL = process.env.ATALAIA_MODEL ?? "claude-sonnet-5-5";

/** Subconjunto do cliente usado aqui, para facilitar testes com mock. */
export interface MessagesClient {
  messages: { create: (params: Anthropic.MessageCreateParamsNonStreaming) => Promise<Anthropic.Message> };
}

/**
 * Fase 1: workflow de uma chamada só.
 * A saída estruturada vem forçando o uso da ferramenta report_findings (tool_choice),
 * e é validada com zod antes de ser usada.
 */
export async function reviewDiff(
  input: DiffInput,
  opts: { client?: MessagesClient; model?: string } = {},
): Promise<ReviewResult> {
  const client = opts.client ?? new Anthropic();
  const response = await client.messages.create({
    model: opts.model ?? DEFAULT_MODEL,
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    tools: [
      {
        name: "report_findings",
        description: "Registra o resultado final da revisão de código.",
        input_schema: reportFindingsInputSchema as unknown as Anthropic.Tool.InputSchema,
      },
    ],
    tool_choice: { type: "tool", name: "report_findings" },
    messages: [
      {
        role: "user",
        content: buildUserMessage({ description: input.description, diff: input.text, truncated: input.truncated }),
      },
    ],
  });

  const toolUse = response.content.find(
    (block): block is Anthropic.ToolUseBlock => block.type === "tool_use" && block.name === "report_findings",
  );
  if (!toolUse) {
    throw new Error("O modelo não chamou report_findings.");
  }
  return ReviewResultSchema.parse(toolUse.input);
}
