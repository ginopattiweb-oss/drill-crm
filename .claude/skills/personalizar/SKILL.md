---
name: personalizar
description: Recetas para adaptar el CRM ya instalado a lo que pida el negocio. Renombrar entidades, agregar o quitar campos extra, cambiar etapas del pipeline, roles, fuentes, moneda, marca y colores, ocultar módulos, sumar una acción de negocio, un módulo nuevo o una tabla nueva. Usala cuando pidan "agregá un campo", "cambiá las etapas", "que diga pacientes", "agregá un módulo", "cambiá los colores", "el cliente quiere que...", o cualquier ajuste después de la instalación.
---

# Personalizar el CRM

Antes de cambiar nada, leé `crm.config.ts` y `src/config/tipos.ts`. **El 80% de los pedidos se resuelven solo con la configuración**, sin tocar componentes. Elegí siempre la receta más simple que cumpla el pedido.

Después de cada cambio:
```bash
npm run config:validar   # si tocaste crm.config.ts
npm run typecheck
npm run verificar        # si tocaste servidor, acciones o migraciones
```
Y mostrá el resultado con una captura (`npm run capturas`) o pidiendo que recarguen la página.

---

## 1. Cambios que se resuelven en `crm.config.ts`

| Pedido | Qué tocar |
| --- | --- |
| "Que diga Pacientes en vez de Clientes" | `entidades.clientes` (`singular`, `plural`, `genero`) |
| Cambiar nombre de una etapa | `pipeline.etapas[i].nombre`. **Nunca cambies el `id`** (los leads guardan el id). |
| Agregar una etapa | Insertá `{ id, nombre, tipo: "abierta" }` en la posición correcta. |
| Quitar una etapa | Primero mové los leads: `update leads set etapa = '<otra>' where etapa = '<id>';` (consola de Neon o `psql`), después sacala de la config. |
| Fuentes de contacto | `pipeline.fuentes` |
| Días para marcar un lead en ámbar | `pipeline.diasAlertaContacto` |
| Duración y horario de citas | `citas.duracionMinutos`, `citas.horaInicio`, `citas.horaFin` |
| Resultados posibles de una cita | `citas.resultados` |
| Citas presenciales | `citas.presencial: true` (pide "Lugar" en vez de link) |
| Estados del cliente y barra de progreso | `clientes.estados`, `clientes.etiquetaProgreso` |
| Cuotas y métodos de pago | `ventas.planesCuotas`, `ventas.metodosPago`, `ventas.diasEntreCuotas` |
| Nombres de los roles | `roles.cierre`, `roles.prospeccion`, `roles.seguimiento` |
| Moneda, idioma regional, zona horaria | `region` |
| Nombre del sistema y del negocio | `marca` |
| Ocultar un módulo | `modulosOcultos: ["finanzas"]` |

### Campos extra (no requieren migración)
Agregá un objeto a `camposExtra.<tabla>`:
```ts
camposExtra: {
  leads: [
    { clave: "presupuesto", etiqueta: "Presupuesto", tipo: "moneda", destacado: true },
    { clave: "zona", etiqueta: "Zona", tipo: "seleccion", opciones: ["Norte", "Sur"] },
  ],
}
```
- `clave` en camelCase, sin tildes ni espacios, y que no choque con un campo núcleo (el validador avisa).
- `destacado: true` lo muestra en la tarjeta del pipeline (usá como máximo 2).
- Tablas válidas: `leads`, `citas`, `clientes`, `ventas`, `pagos`, `catalogo`, `equipo`.
- El campo aparece solo en el panel de registro, en el explorador Base y en la paleta de comandos.
- **Quitar** un campo extra solo lo oculta: los datos siguen en la columna `extra`. Si piden borrarlos de verdad: `update <tabla> set extra = extra - '<clave>';`

## 2. Colores y marca visual

Los tokens están en `src/app/globals.css` (bloque `:root`). La regla de diseño es: **turquesa = vivo** (solo para lo que está pasando ahora y para el foco); violeta, eléctrico, magenta y lila son el ambiente.

Para adaptar la paleta a la marca del cliente:
1. Cambiá `--violeta`, `--electrico`, `--magenta` y `--lila` por cuatro tonos de la marca, del más profundo al más claro.
2. Actualizá los mismos colores en el shader de `src/componentes/os/Aurora.tsx` (los `vec3` de `violeta`, `electrico`, `magenta` y `lila`, en valores de 0 a 1: hex / 255).
3. Revisá que el texto siga teniendo contraste AA sobre el vidrio (`--texto-2` sobre el fondo).
4. Sacá capturas y miralas antes de dar el cambio por terminado.

El logo (cuadradito con degradado) está en `src/componentes/os/BarraEstado.tsx` y `src/app/ingresar/page.tsx`. El favicon es `src/app/icon.svg`.

## 3. Lógica de negocio nueva

### Una acción nueva (por ejemplo, "enviar presupuesto")
1. Agregala en `src/servidor/acciones/index.ts` con `accion({ descripcion, entrada: z.object(...), ejecutar })`. Usá `transaccion(ctx, ...)` y las funciones `insertar`, `actualizar` y `obtenerRegistro` de `repositorio.ts`.
2. Sumala al objeto `ACCIONES`. Queda disponible en `POST /api/acciones/<nombre>`.
3. Desde la interfaz, llamala con `accion("<nombre>", datos, "Mensaje de éxito")` (`src/cliente/api.ts`). El store se actualiza solo con lo que devuelva.
4. La `descripcion` tiene que explicar en lenguaje natural qué hace: es lo que va a leer el agente de IA.
5. Agregá un caso en `scripts/verificar.ts`.

### Una métrica nueva
Funciones puras en `src/lib/metricas.ts`. Se usan tanto en el navegador como en `src/servidor/lecturas.ts`.

### Un módulo nuevo
1. Componente en `src/componentes/modulos/<Nombre>.tsx` envuelto en `<Modulo titulo=... >` (ya trae la transición de vista y la cascada).
2. Página en `src/app/(os)/<ruta>/page.tsx` que lo renderice.
3. Entrada en `src/cliente/modulos.ts` con un ícono de `lucide-react`.
4. Usá `Tarjeta`, `Numero`, `Segmentado`, `Vacio` y `Entra` de `src/componentes/ui`. Un solo elemento con movimiento autónomo por vista.

### Una tabla nueva (solo si de verdad no entra en las 7 núcleo)
Pensalo dos veces: casi todo entra como campo extra o en `catalogo`. Si hace falta:
1. Migración nueva `migraciones/00X_<nombre>.sql` con la tabla, `extra jsonb`, `creado`, `actualizado` y los dos triggers (copiá el bloque `do $$ ... $$` de `001_inicial.sql`).
2. Agregá el nombre a `TABLAS` en `src/config/tipos.ts`, la entidad en `configSchema.entidades` y sus campos en `construirEsquema` (`src/config/esquema.ts`).
3. Agregala a `RegistrosPorTabla` en `src/tipos.ts` y al estado inicial del store (`src/cliente/store.ts`).
4. `npm run db:migrar`, `npm run typecheck`, `npm run verificar`.

## 4. Qué no hacer
- No escribir nombres de rubro en componentes ("paciente", "propiedad"): siempre `config.entidades.*`.
- No crear columnas nuevas para algo que puede ser un campo extra.
- No cambiar ids de etapas que ya tienen datos.
- No usar librerías de gráficos prearmadas: los gráficos son SVG con `d3-scale`, `d3-shape` y `motion`.
- No animar propiedades de layout en bucle: solo `transform` y `opacity`.
