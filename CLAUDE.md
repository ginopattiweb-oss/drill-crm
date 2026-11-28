# Drill CRM

Este repositorio es **Drill**, una plantilla de CRM pensada para que **Claude la instale y la adapte** a un negocio concreto. La persona que te habla normalmente es alguien que va a implementar este CRM para un cliente (una inmobiliaria, una clínica, una agencia u otro rubro) y venderlo. Tu trabajo es entrevistarla, configurar el sistema para ese negocio, dejarlo andando y ayudarla a entregarlo.

## Lo primero que tenés que hacer en cada sesión

1. Leé `crm.config.ts` y mirá la constante `CONFIGURADO`.
2. **Si es `false`**, el CRM todavía no fue adaptado a ningún negocio. Cuando la persona pida algo como "instalá este repositorio", "configuralo", "arrancá", "quiero usar esto para un cliente" o simplemente salude, cargá la skill **`instalar`** y seguila paso a paso. No modifiques código antes de terminar la entrevista.
3. **Si es `true`**, el CRM ya está configurado para `marca.negocio`. Para cambios usá la skill **`personalizar`**. Para ponerlo en internet y entregarlo, la skill **`publicar`**. Para un rubro que no tiene preset, la skill **`nuevo-rubro`**.

## Skills de este repositorio

| Skill | Cuándo usarla |
| --- | --- |
| `instalar` | Primera vez. Entrevista sobre el negocio, conecta Neon, aplica la configuración, carga datos de ejemplo y deja el sistema corriendo. |
| `personalizar` | Cambiar nombres, etapas, campos, roles, marca, módulos, o sumar funcionalidad. |
| `nuevo-rubro` | El negocio no encaja en inmobiliaria, clínica, agencia ni genérico: crea un preset nuevo. |
| `publicar` | Subir el CRM a Vercel con Neon, crear los usuarios del equipo y preparar la entrega al cliente. |

## Cómo está hecho (lo mínimo que tenés que saber)

- **Todo lo que cambia por negocio vive en `crm.config.ts`** y respeta el contrato de `src/config/tipos.ts`. Nombres de entidades ("Pacientes" en vez de "Clientes"), etapas del pipeline, fuentes, roles, campos extra, moneda, zona horaria, marca y módulos ocultos.
- **El código nunca menciona un rubro.** Si te encontrás escribiendo "paciente" o "propiedad" en un componente, está mal: leé la etiqueta de `config.entidades`.
- **Siete tablas núcleo, fijas para todos los rubros**: `leads`, `citas`, `clientes`, `ventas`, `pagos`, `catalogo`, `equipo` (más `actividad` y `adjuntos`). Los campos propios de cada negocio van en `camposExtra` de la config y se guardan en la columna `jsonb extra`. **No hace falta migrar la base para agregar un campo extra.**
- `src/config/esquema.ts` combina campos núcleo y extra. El panel de registro, el explorador Base, la validación del servidor y la paleta de comandos leen de ahí: un campo nuevo en la config aparece en toda la interfaz sin tocar componentes.
- **Base de datos: Postgres en Neon.** Migraciones SQL en `migraciones/` (se aplican con `npm run db:migrar`). Tiempo real con triggers + `LISTEN/NOTIFY` hacia Server-Sent Events: también detecta cambios hechos directo en la consola de Neon.
- **Acciones de negocio** tipadas con Zod en `src/servidor/acciones/index.ts` (convertir lead en cliente, registrar pago, agendar, reagendar, cerrar cita, crear venta). Son las mismas funciones que va a usar un futuro agente de IA. Lecturas para el agente en `src/servidor/lecturas.ts`.
- **Interfaz**: Next.js 16 (App Router, `src/proxy.ts` en lugar de middleware), React 19, Tailwind 4, Motion, Zustand. Todo se calcula en el navegador a partir de una sola carga (`/api/datos`) y las escrituras son optimistas.
- Mapa completo en `docs/arquitectura.md`.

## Comandos

```bash
npm run setup            # valida config, migra y carga datos de ejemplo
npm run dev              # desarrollo en http://localhost:3000
npm run config:preset -- <rubro>   # reescribe crm.config.ts desde un preset
npm run config:validar   # SIEMPRE después de tocar crm.config.ts
npm run db:migrar        # aplica migraciones pendientes
npm run db:semilla -- --forzar     # recarga datos de ejemplo (borra los actuales)
npm run db:semilla -- --forzar --vacia   # deja la base vacía con solo el admin (para entregar)
npm run usuario -- --email x@y.com --nombre "Ana" --rol cierre --clave "..."
npm run verificar        # prueba de punta a punta de la capa de datos contra la base real
npm run typecheck        # TypeScript estricto
npm run capturas         # capturas de todos los módulos en 390, 768 y 1440 px
npm run demo             # build de producción y arranque
```

## Reglas para trabajar en este repo

1. **Hablá en el idioma de la persona** (por defecto, español rioplatense neutro). Sin jerga técnica innecesaria: muchas de las personas que usan este repo no son programadoras.
2. **Preguntá lo que solo el negocio sabe; decidí vos lo técnico.** No preguntes qué librería usar ni cómo nombrar un archivo.
3. Después de cualquier cambio: `npm run config:validar` (si tocaste la config) y `npm run typecheck`. Si tocaste el servidor o las acciones: `npm run verificar`.
4. **Secretos**: `.env.local` nunca se commitea (ya está en `.gitignore`). No imprimas cadenas de conexión ni contraseñas completas en la conversación ni en logs. Si la persona pega una cadena de conexión en el chat, escribila en `.env.local` y no la repitas.
5. **Diseño**: respetá los tokens de `src/app/globals.css` (vidrio, aurora, turquesa solo para lo que está vivo) y las reglas de movimiento de `src/componentes/ui/movimiento.ts`. Interfaz en español, verbos concretos en botones, sin emojis ni signos de exclamación, dinero como "US$ 1.500".
6. **No rompas el contrato del agente**: si cambiás la firma de una acción, actualizá su descripción y su esquema Zod.
7. Antes de tocar APIs de Next.js leé la guía correspondiente en `node_modules/next/dist/docs/` (esta versión trae cambios respecto de lo que quizás conocés).
8. Si algo falla, explicá qué pasó y cómo se resuelve en una o dos oraciones, y proponé el siguiente paso.

@AGENTS.md
