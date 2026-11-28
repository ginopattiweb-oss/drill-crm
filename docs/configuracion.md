# Configuración por negocio

Todo lo que cambia de un negocio a otro está en `crm.config.ts`. El contrato completo (con tipos y validaciones) está en `src/config/tipos.ts`. Después de cada cambio: `npm run config:validar`.

| Propiedad | Qué define | Ejemplo |
| --- | --- | --- |
| `rubro` | Preset de origen; la semilla usa `presets/<rubro>.ts` | `"clinica"` |
| `marca.nombreSistema` | Nombre que se ve en la barra y el login (por defecto "Drill") | `"Drill"` |
| `marca.negocio` | Nombre del negocio, se usa en saludos | `"Clínica Lumen"` |
| `marca.descripcion` | Una línea sobre qué vende | |
| `region.locale` | Formato de números y fechas | `"es-AR"` |
| `region.zonaHoraria` | Zona IANA del negocio | `"America/Argentina/Buenos_Aires"` |
| `region.moneda` | Código y símbolo | `{ codigo: "USD", simbolo: "US$" }` |
| `entidades.<tabla>` | Singular, plural y género de cada entidad | `{ singular: "Turno", plural: "Turnos", genero: "m" }` |
| `pipeline.etapas` | Etapas en orden, con `id` estable, `nombre` y `tipo` (`abierta`, `ganada`, `perdida`) | |
| `pipeline.fuentes` | De dónde llegan los contactos | |
| `pipeline.diasAlertaContacto` | Días sin contacto para marcar en ámbar | `7` |
| `citas.duracionMinutos`, `horaInicio`, `horaFin` | Duración por defecto y horario visible | `45`, `9`, `19` |
| `citas.resultados` | Opciones al cerrar una cita | |
| `citas.presencial` | Pide "Lugar" en vez de link | `true` |
| `clientes.estados` | Estados después de la venta | |
| `clientes.etiquetaProgreso` | Qué mide la barra de progreso | `"Avance del tratamiento"` |
| `ventas.metodosPago` | Métodos de cobro | |
| `ventas.planesCuotas` | Cuotas ofrecidas | `[1, 3, 6]` |
| `ventas.diasEntreCuotas` | Frecuencia de vencimiento | `30` |
| `roles` | Nombre de los roles de cierre, prospección y seguimiento | |
| `camposExtra.<tabla>` | Campos propios del negocio, sin migraciones | ver abajo |
| `modulosOcultos` | Módulos que no se muestran | `["finanzas"]` |

## Tablas y su nombre interno

| Interno | Qué representa |
| --- | --- |
| `leads` | Personas o empresas interesadas, en el pipeline |
| `citas` | Llamadas, visitas, turnos o reuniones |
| `clientes` | Quienes ya compraron |
| `ventas` | Cada venta, operación, contrato o plan |
| `pagos` | Cada cuota o cobro de una venta |
| `catalogo` | Lo que se vende: productos, servicios, propiedades, tratamientos |
| `equipo` | Las personas del negocio, con su rol y acceso |

## Campos extra

```ts
{ clave: "obraSocial", etiqueta: "Obra social", tipo: "seleccion", opciones: ["Particular", "OSDE"], destacado: true, ayuda: "Texto de ayuda opcional" }
```

Tipos: `texto`, `textoLargo`, `email`, `telefono`, `url`, `numero`, `moneda`, `porcentaje`, `fecha`, `fechaHora`, `seleccion`, `multiple`, `casilla`, `valoracion`.

Se guardan en la columna `extra` (jsonb) de cada tabla: agregar o quitar uno no requiere migración.

## `CONFIGURADO`

`export const CONFIGURADO = false` le indica al agente que el CRM todavía no fue adaptado a un negocio y que tiene que empezar la instalación guiada. La guía `guias/instalar.md` lo pasa a `true` al terminar.
