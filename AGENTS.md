# Instrucciones para agentes

Las instrucciones principales de este repositorio están en `CLAUDE.md`. Cualquier agente (Claude Code, Codex, Cursor u otro) debe leerlo primero: explica cómo detectar si el CRM ya fue configurado, qué skills hay en `.claude/skills/` y las reglas de trabajo.

Resumen: si `CONFIGURADO` es `false` en `crm.config.ts`, seguí `.claude/skills/instalar/SKILL.md` antes de cualquier otra cosa.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
