#!/usr/bin/env node
import { parseArgs } from "node:util";
import { readGitDiff } from "./sources/diff.js";
import { reviewDiff, DEFAULT_MODEL } from "./agent/review.js";
import { formatConsole, exitCodeFor } from "./reporters/console.js";

const HELP = `atalaia review [opções]

Revisa um diff git com Claude e lista bugs, falhas de segurança e melhorias.

Opções:
  --repo <caminho>     repositório a analisar (padrão: diretório atual)
  --base <ref>         compara <ref>...HEAD (ex.: origin/main). Sem isso usa mudanças não commitadas
  --max-chars <n>      limite de caracteres do diff enviado (padrão: 120000)
  --model <id>         modelo (padrão: ${DEFAULT_MODEL})
  --json               saída em JSON (para CI)
  -h, --help           mostra esta ajuda

Requer a variável ANTHROPIC_API_KEY.`;

async function main(): Promise<number> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      repo: { type: "string", default: process.cwd() },
      base: { type: "string" },
      "max-chars": { type: "string", default: "120000" },
      model: { type: "string" },
      json: { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });

  if (values.help || positionals[0] !== "review") {
    console.log(HELP);
    return values.help ? 0 : 2;
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error("Defina ANTHROPIC_API_KEY no ambiente.");
    return 2;
  }

  const diff = readGitDiff({
    cwd: values.repo as string,
    base: values.base,
    maxChars: Number(values["max-chars"]),
  });
  if (diff.text.trim() === "") {
    console.log("Nenhuma mudança para revisar.");
    return 0;
  }

  const result = await reviewDiff(diff, { model: values.model });
  console.log(values.json ? JSON.stringify(result, null, 2) : formatConsole(result));
  return exitCodeFor(result);
}

main().then(
  (code) => process.exit(code),
  (err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(2);
  },
);
