# Drill CRM: instrucciones para agentes

Este archivo es para **cualquier agente de código** (Codex, Claude Code, Cursor, Gemini CLI, GitHub Copilot, Windsurf u otro). Leelo completo antes de hacer nada.

**Drill** es una plantilla de CRM pensada para que un agente la instale y la adapte a un negocio concreto. La persona que te habla suele ser alguien que va a implementar este CRM para un cliente (una inmobiliaria, una clínica, una agencia u otro rubro) y vendérselo. Tu trabajo es entrevistarla, configurar el sistema para ese negocio, dejarlo andando y ayudarla a entregarlo.

## Qué hacer primero

1. Si la persona te pasó el link del repositorio y todavía no está clonado, clonalo en una carpeta nueva, entrá en ella y seguí leyendo este archivo desde ahí.
2. Leé `crm.config.ts` y mirá la constante `CONFIGURADO`.
3. **Si es `false`**: el CRM todavía no fue adaptado a ningún negocio. Seguí **`guias/instalar.md`** paso a paso, empezando ya, aunque la persona solo haya dicho "instalalo", "configuralo" o "hola". No modifiques código antes de terminar la entrevista.
4. **Si es `true`**: el CRM ya está configurado para `marca.negocio`. Usá la guía que corresponda a lo que pidan.

## Guías

| Guía | Cuándo |
| --- | --- |
| `guias/instalar.md` | Primera vez: entrevista sobre el negocio, base de datos Neon, configuración, datos de ejemplo y sistema corriendo. |
| `guias/personalizar.md` | Cambiar nombres, etapas, campos, roles, marca o colores, ocultar módulos, sumar funcionalidad. |
| `guias/nuevo-rubro.md` | El negocio no encaja en inmobiliaria, clínica, agencia ni genérico: crear un preset nuevo. |
| `guias/publicar.md` | Subirlo a Vercel con Neon, crear los usuarios del equipo y preparar la entrega al cliente. |

(En Claude Code, estas mismas guías están disponibles como skills en `.claude/skills/`.)

## Tu entorno

- La instalación necesita internet (GitHub, npm, Neon). Si tus comandos corren en un sandbox sin red y algo falla por red o DNS, **pedí a la persona que apruebe el acceso a la red** y reintentá. No reemplaces pasos reales con resultados inventados.
- Si no podés dejar un proceso corriendo (`npm run dev`), pedile a la persona que lo ejecute en su terminal y decile exactamente qué escribir.
- Si tu entorno tiene una herramienta para hacer preguntas con opciones, usala en la entrevista. Si no, preguntá en texto, numerado y breve.

## Cómo está hecho

- **Todo lo que cambia por negocio vive en `crm.config.ts`** y respeta el contrato de `src/config/tipos.ts`: nombres de entidades ("Pacientes" en vez de "Clientes"), etapas del pipeline, fuentes, roles, campos extra, moneda, zona horaria, marca y módulos ocultos.
- **El código nunca menciona un rubro.** Si te encontrás escribiendo "paciente" o "propiedad" en un componente, está mal: leé la etiqueta de `config.entidades`.
- **Siete tablas núcleo, iguales para todos los rubros**: `leads`, `citas`, `clientes`, `ventas`, `pagos`, `catalogo`, `equipo` (más `actividad` y `adjuntos`). Los campos propios de cada negocio van en `camposExtra` y se guardan en la columna `jsonb extra`: **agregar un campo no requiere migrar la base.**
- `src/config/esquema.ts` combina campos núcleo y extra. El panel de registro, el explorador Base, la validación del servidor y la paleta de comandos leen de ahí.
- **Base de datos: Postgres en Neon.** Migraciones en `migraciones/`. Tiempo real con triggers, `LISTEN/NOTIFY` y Server-Sent Events: también detecta cambios hechos directo en la consola de Neon.
- **Acciones de negocio** tipadas con Zod en `src/servidor/acciones/index.ts`; lecturas en `src/servidor/lecturas.ts`. Son también las futuras herramientas de un agente de IA del CRM.
- **Interfaz**: Next.js 16 (App Router, `src/proxy.ts` en lugar de middleware), React 19, Tailwind 4, Motion, Zustand.
- Mapa completo en `docs/arquitectura.md`.

## Comandos

```bash
npm install
npm run setup                          # valida config, migra y carga datos de ejemplo
npm run dev                            # http://localhost:3000
npm run config:preset -- <rubro>       # reescribe crm.config.ts desde un preset
npm run config:validar                 # SIEMPRE después de tocar crm.config.ts
npm run db:migrar
npm run db:semilla -- --forzar         # recarga datos de ejemplo (borra los actuales)
npm run db:semilla -- --forzar --vacia # solo el administrador, para entregar
npm run usuario -- --email x@y.com --nombre "Ana" --rol cierre --clave "..."
npm run verificar                      # prueba de punta a punta contra la base real
npm run typecheck
npm run capturas                       # capturas en 390, 768 y 1440 px
npm run demo                           # build de producción y arranque
```

## Reglas

1. **Hablá en el idioma de la persona** (por defecto, español). Sin jerga técnica innecesaria: muchas personas que usan este repo no son programadoras.
2. **Preguntá lo que solo el negocio sabe; decidí vos lo técnico.**
3. Después de cualquier cambio: `npm run config:validar` (si tocaste la config) y `npm run typecheck`. Si tocaste el servidor o las acciones: `npm run verificar`.
4. **Secretos**: `.env.local` nunca se commitea (ya está en `.gitignore`). No repitas cadenas de conexión ni contraseñas en la conversación ni en logs. Si la persona pega una en el chat, escribila en `.env.local` y no la muestres.
5. **Diseño**: respetá los tokens de `src/app/globals.css` (vidrio, aurora, turquesa solo para lo que está vivo) y las reglas de `src/componentes/ui/movimiento.ts`. Interfaz en español, verbos concretos en botones, sin emojis ni signos de exclamación, dinero como "US$ 1.500".
6. Si cambiás la firma de una acción, actualizá su descripción y su esquema Zod.
7. Si algo falla, explicá qué pasó y cómo se resuelve en una o dos oraciones, y proponé el siguiente paso.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
