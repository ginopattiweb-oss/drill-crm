/**
 * Contrato de configuración del CRM.
 *
 * Todo lo que cambia de un negocio a otro vive en `crm.config.ts` y respeta este esquema:
 * nombres de las entidades, etapas del pipeline, roles del equipo, campos extra, marca y moneda.
 * El código del CRM nunca menciona un rubro: lee siempre de acá.
 *
 * Si agregás una propiedad nueva, agregala también a `docs/configuracion.md`.
 */
import { z } from "zod";

/** Las 7 tablas núcleo. Sus nombres internos no cambian nunca; lo que cambia es cómo se llaman en pantalla. */
export const TABLAS = ["leads", "citas", "clientes", "ventas", "pagos", "catalogo", "equipo"] as const;
export type Tabla = (typeof TABLAS)[number];

export const TIPOS_CAMPO = [
  "texto",
  "textoLargo",
  "email",
  "telefono",
  "url",
  "numero",
  "moneda",
  "porcentaje",
  "fecha",
  "fechaHora",
  "seleccion",
  "multiple",
  "casilla",
  "valoracion",
  "vinculo",
] as const;
export type TipoCampo = (typeof TIPOS_CAMPO)[number];

const clave = z
  .string()
  .regex(/^[a-z][a-zA-Z0-9]*$/, "Usá camelCase sin espacios ni tildes, por ejemplo: presupuestoMaximo");

export const campoExtraSchema = z.object({
  clave,
  etiqueta: z.string().min(1),
  tipo: z.enum(TIPOS_CAMPO).exclude(["vinculo"]),
  opciones: z.array(z.string().min(1)).optional(),
  ayuda: z.string().optional(),
  /** Si es true, se muestra en la tarjeta del pipeline o en la grilla del módulo. */
  destacado: z.boolean().optional(),
});
export type CampoExtra = z.infer<typeof campoExtraSchema>;

const nombresSchema = z.object({
  singular: z.string().min(1),
  plural: z.string().min(1),
  /** Género gramatical, para escribir "Nuevo lead" o "Nueva visita". */
  genero: z.enum(["m", "f"]),
});

export const etapaSchema = z.object({
  id: clave,
  nombre: z.string().min(1),
  /** abierta: en curso. ganada: dispara "Convertir en cliente". perdida: sale del embudo. */
  tipo: z.enum(["abierta", "ganada", "perdida"]),
});

export const configSchema = z.object({
  /** Identificador del rubro de origen (inmobiliaria, clinica, agencia, generico u otro). */
  rubro: z.string().min(1),
  marca: z.object({
    /** Nombre del sistema que ve el cliente, por ejemplo "Atlas OS" o "Casa Norte CRM". */
    nombreSistema: z.string().min(1),
    /** Nombre del negocio, se usa en saludos y en el login. */
    negocio: z.string().min(1),
    /** Una línea que resume qué hace el negocio. */
    descripcion: z.string().min(1),
  }),
  region: z.object({
    locale: z.string().default("es-AR"),
    zonaHoraria: z.string().default("America/Argentina/Buenos_Aires"),
    moneda: z.object({ codigo: z.string().length(3), simbolo: z.string().min(1) }),
  }),
  entidades: z.object({
    leads: nombresSchema,
    citas: nombresSchema,
    clientes: nombresSchema,
    ventas: nombresSchema,
    pagos: nombresSchema,
    catalogo: nombresSchema,
    equipo: nombresSchema,
  }),
  pipeline: z.object({
    etapas: z.array(etapaSchema).min(3),
    /** De dónde llegan los leads. */
    fuentes: z.array(z.string().min(1)).min(1),
    /** Días sin contacto a partir de los cuales una tarjeta se marca en ámbar. */
    diasAlertaContacto: z.number().int().positive().default(7),
  }),
  citas: z.object({
    duracionMinutos: z.number().int().positive().default(45),
    /** Horario visible en la vista Semana. */
    horaInicio: z.number().int().min(0).max(23).default(9),
    horaFin: z.number().int().min(1).max(24).default(19),
    /** Resultados posibles al cerrar una cita. */
    resultados: z.array(z.string().min(1)).min(1),
    /** Si las citas suelen ser presenciales, el link se reemplaza por "Lugar". */
    presencial: z.boolean().default(false),
  }),
  clientes: z.object({
    estados: z.array(z.string().min(1)).min(1),
    /** Qué mide la barra de progreso del cliente (avance del tratamiento, de la obra, del programa). */
    etiquetaProgreso: z.string().min(1),
  }),
  ventas: z.object({
    metodosPago: z.array(z.string().min(1)).min(1),
    /** Cantidad de cuotas que se ofrecen al crear una venta. */
    planesCuotas: z.array(z.number().int().positive()).min(1),
    diasEntreCuotas: z.number().int().positive().default(30),
  }),
  /** Los tres roles funcionales del equipo, con el nombre que usa este negocio. */
  roles: z.object({
    cierre: z.string().min(1),
    prospeccion: z.string().min(1),
    seguimiento: z.string().min(1),
  }),
  camposExtra: z
    .object({
      leads: z.array(campoExtraSchema),
      citas: z.array(campoExtraSchema),
      clientes: z.array(campoExtraSchema),
      ventas: z.array(campoExtraSchema),
      pagos: z.array(campoExtraSchema),
      catalogo: z.array(campoExtraSchema),
      equipo: z.array(campoExtraSchema),
    })
    .partial(),
  /** Módulos que este negocio no necesita. Se ocultan del dock. */
  modulosOcultos: z.array(z.enum(["agenda", "clientes", "finanzas", "equipo", "catalogo", "base"])).default([]),
});

export type ConfigEntrada = z.input<typeof configSchema>;
export type Config = z.output<typeof configSchema>;
export type Etapa = z.infer<typeof etapaSchema>;
export type RolFuncional = keyof Config["roles"];

/** Helper para escribir la config con autocompletado. */
export function definirConfig(c: ConfigEntrada): ConfigEntrada {
  return c;
}
