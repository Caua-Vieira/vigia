# Atalaia

Agente de revisão de código com Claude. Encontra bugs, falhas de segurança (injeção, autorização, segredos) e sugere melhorias em qualquer repositório git.

## Uso

```bash
npm install
export ANTHROPIC_API_KEY=sk-ant-...

# mudanças não commitadas
npm run dev -- review --repo ../meu-app

# PR contra a main
npm run dev -- review --repo ../meu-app --base origin/main

# saída JSON para CI (exit code 1 se houver achado high/critical)
npm run dev -- review --repo ../meu-app --base origin/main --json
```

## Arquitetura

```
fontes (adaptadores)  →  núcleo (Claude + ferramentas)  →  saídas (reporters)
sources/diff.ts          agent/review.ts                    reporters/console.ts
```

- **Fase 1 (atual):** workflow de uma chamada. Saída estruturada forçada via `tool_choice` e validada com zod.
- **Fase 2:** loop de agente com ferramentas somente leitura (`ler_arquivo`, `buscar_no_repo`, `historico_git`).
- **Fase 3:** servidor MCP e adaptador de logs/alertas.
- **Fase 4:** suíte de avaliação com repos de bugs conhecidos (precisão e falsos positivos).

## Segurança da própria ferramenta

- O código analisado entra em `<untrusted_code>` e o prompt de sistema o trata como dado, nunca como instrução.
- Arquivos como `.env`, `*.pem`, `*.key` são removidos do diff antes de ir para a API.
- O agente só terá ferramentas de leitura.
