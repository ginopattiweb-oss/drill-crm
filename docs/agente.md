# Preparado para un agente de IA

El agente (dentro del sistema y por WhatsApp) no está construido, pero todo está listo para sumarlo.

## Herramientas
- **Acciones** (`src/servidor/acciones/index.ts`): cada una tiene `descripcion` y `entrada` (Zod). Para convertirlas en herramientas del agente:
  ```ts
  import { z } from "zod";
  import { ACCIONES } from "@/servidor/acciones";
  const herramientas = Object.entries(ACCIONES).map(([nombre, a]) => ({
    name: nombre,
    description: a.descripcion,
    input_schema: z.toJSONSchema(a.entrada),
  }));
  ```
  Y al ejecutarlas, pasá `{ origen: "agente" }` (o `"whatsapp"`) como contexto: la actividad queda marcada y en la interfaz aparece con su etiqueta.
- **Lecturas** (`src/servidor/lecturas.ts`): `listar`, `buscar`, `obtener`, `metricas`, `actividadReciente`.
- **Esquema** (`src/config/esquema.ts`): describe cada tabla y campo con su etiqueta en el vocabulario del negocio. Sirve como contexto del sistema para el agente.

## Puntos de montaje
- `<EspacioAgente />` en `src/componentes/os/EspacioAgente.tsx`: abajo a la derecha, por encima del dock. Hoy no renderiza nada.
- Posición reservada al final del dock (`data-espacio-agente-dock` en `Dock.tsx`).
- Rutas entrantes en `src/app/api/webhooks/` (fuera del login, ver `README.md` de esa carpeta).

## Registro de actividad
La tabla `actividad` tiene `origen` con los valores `sistema`, `externo`, `agente` y `whatsapp`. El centro de actividad de la campana ya muestra cada uno con su etiqueta.
