import { execFileSync } from "node:child_process";

export interface DiffInput {
  /** Texto do diff (já truncado, se necessário). */
  text: string;
  truncated: boolean;
  description: string;
}

const SECRET_FILE = /(^|\/)(\.env(\..*)?|.*\.pem|.*\.key|id_rsa.*|credentials.*)$/i;

/** Remove do diff os blocos de arquivos que provavelmente contêm segredos reais. */
export function stripSecretFiles(diff: string): string {
  const parts = diff.split(/^(?=diff --git )/m);
  return parts
    .filter((block) => {
      const m = block.match(/^diff --git a\/(.+?) b\//);
      return !(m && m[1] && SECRET_FILE.test(m[1]));
    })
    .join("");
}

export function truncateDiff(diff: string, maxChars: number): { text: string; truncated: boolean } {
  if (diff.length <= maxChars) return { text: diff, truncated: false };
  return { text: diff.slice(0, maxChars), truncated: true };
}

/**
 * Lê o diff de um repositório git.
 * `base` pode ser uma branch/commit (ex.: "origin/main"); sem base usa as mudanças não commitadas.
 */
export function readGitDiff(opts: { cwd: string; base?: string; maxChars: number }): DiffInput {
  const args = opts.base ? ["diff", "--unified=5", `${opts.base}...HEAD`] : ["diff", "--unified=5", "HEAD"];
  const raw = execFileSync("git", args, {
    cwd: opts.cwd,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  const { text, truncated } = truncateDiff(stripSecretFiles(raw), opts.maxChars);
  return {
    text,
    truncated,
    description: opts.base ? `diff ${opts.base}...HEAD` : "mudanças não commitadas (HEAD)",
  };
}
