/**
 * Esquema completo del CRM: campos núcleo de cada tabla más los campos extra de la config.
 *
 * Es la única fuente de verdad sobre campos. La lee el panel de registro, el explorador Base,
 * la validación del servidor y las herramientas del agente. Ningún componente menciona un campo
 * por su cuenta: si no está acá, no existe.
 */
import type { CampoExtra, Config, Tabla, TipoCampo } from "./tipos";
import { TABLAS } from "./tipos";

export const ESTADOS_CITA = ["Agendada", "Realizada", "No asistió", "Cancelada"] as const;
export const ESTADOS_VENTA = ["Activa", "Pagada", "Cancelada"] as const;
export const ESTADOS_PAGO = ["Pendiente", "Pagado"] as const;
/** "Vencido" no se guarda: se calcula cuando un pago Pendiente tiene vencimiento pasado. */
export const ESTADO_PAGO_VENCIDO = "Vencido";

export interface CampoDef {
  clave: string;
  /** Columna en Postgres. Los campos extra viven en la columna jsonb `extra`. */
  columna: string | null;
  etiqueta: string;
  tipo: TipoCampo;
  /** Valores guardados. Si existe `etiquetasOpciones`, en pantalla se muestran esas etiquetas. */
  opciones?: readonly string[];
  etiquetasOpciones?: Record<string, string>;
  /** Para vínculos: tabla destino. */
  vinculo?: Tabla;
  soloLectura?: boolean;
  requerido?: boolean;
  extra?: boolean;
  ayuda?: string;
  destacado?: boolean;
}

export interface TablaDef {
  id: Tabla;
  singular: string;
  plural: string;
  genero: "m" | "f";
  campoPrincipal: string;
  campos: CampoDef[];
}

export type Esquema = Record<Tabla, TablaDef>;

function c(clave: string, columna: string, etiqueta: string, tipo: TipoCampo, extra: Partial<CampoDef> = {}): CampoDef {
  return { clave, columna, etiqueta, tipo, ...extra };
}

const comunes = (): CampoDef[] => [
  c("creado", "creado", "Creado", "fechaHora", { soloLectura: true }),
  c("actualizado", "actualizado", "Actualizado", "fechaHora", { soloLectura: true }),
];

export function construirEsquema(cfg: Config): Esquema {
  const e = cfg.entidades;
  const rolesNombres = [cfg.roles.cierre, cfg.roles.prospeccion, cfg.roles.seguimiento, "Administración"];

  const base: Record<Tabla, Omit<TablaDef, "id" | "singular" | "plural" | "genero">> = {
    leads: {
      campoPrincipal: "nombre",
      campos: [
        c("nombre", "nombre", "Nombre", "texto", { requerido: true }),
        c("etapa", "etapa", "Etapa", "seleccion", {
          opciones: cfg.pipeline.etapas.map((x) => x.id),
          etiquetasOpciones: Object.fromEntries(cfg.pipeline.etapas.map((x) => [x.id, x.nombre])),
          requerido: true,
        }),
        c("email", "email", "Email", "email"),
        c("telefono", "telefono", "Teléfono", "telefono"),
        c("fuente", "fuente", "Fuente", "seleccion", { opciones: cfg.pipeline.fuentes }),
        c("interes", "interes", "Nivel de interés", "valoracion"),
        c("catalogoId", "catalogo_id", `${e.catalogo.singular} de interés`, "vinculo", { vinculo: "catalogo" }),
        c("responsableId", "responsable_id", "Responsable", "vinculo", { vinculo: "equipo" }),
        c("ultimoContacto", "ultimo_contacto", "Último contacto", "fecha"),
        c("notas", "notas", "Notas", "textoLargo"),
      ],
    },
    citas: {
      campoPrincipal: "titulo",
      campos: [
        c("titulo", "titulo", "Título", "texto", { requerido: true }),
        c("inicio", "inicio", "Fecha y hora", "fechaHora", { requerido: true }),
        c("duracionMin", "duracion_min", "Duración (minutos)", "numero"),
        c("estado", "estado", "Estado", "seleccion", { opciones: ESTADOS_CITA }),
        c("resultado", "resultado", "Resultado", "seleccion", { opciones: cfg.citas.resultados }),
        c("leadId", "lead_id", e.leads.singular, "vinculo", { vinculo: "leads" }),
        c("clienteId", "cliente_id", e.clientes.singular, "vinculo", { vinculo: "clientes" }),
        c("responsableId", "responsable_id", "Responsable", "vinculo", { vinculo: "equipo" }),
        cfg.citas.presencial ? c("link", "link", "Lugar", "texto") : c("link", "link", "Link de la reunión", "url"),
        c("notas", "notas", "Notas", "textoLargo"),
      ],
    },
    clientes: {
      campoPrincipal: "nombre",
      campos: [
        c("nombre", "nombre", "Nombre", "texto", { requerido: true }),
        c("estado", "estado", "Estado", "seleccion", { opciones: cfg.clientes.estados }),
        c("progreso", "progreso", cfg.clientes.etiquetaProgreso, "porcentaje"),
        c("email", "email", "Email", "email"),
        c("telefono", "telefono", "Teléfono", "telefono"),
        c("catalogoId", "catalogo_id", e.catalogo.singular, "vinculo", { vinculo: "catalogo" }),
        c("responsableId", "responsable_id", cfg.roles.seguimiento, "vinculo", { vinculo: "equipo" }),
        c("leadId", "lead_id", `${e.leads.singular} de origen`, "vinculo", { vinculo: "leads", soloLectura: true }),
        c("fechaInicio", "fecha_inicio", "Fecha de inicio", "fecha"),
        c("notas", "notas", "Notas", "textoLargo"),
      ],
    },
    ventas: {
      campoPrincipal: "concepto",
      campos: [
        c("concepto", "concepto", "Concepto", "texto", { requerido: true }),
        c("monto", "monto", "Monto total", "moneda", { requerido: true }),
        c("cuotas", "cuotas", "Cuotas", "numero", { soloLectura: true }),
        c("estado", "estado", "Estado", "seleccion", { opciones: ESTADOS_VENTA }),
        c("fecha", "fecha", "Fecha", "fecha"),
        c("clienteId", "cliente_id", e.clientes.singular, "vinculo", { vinculo: "clientes" }),
        c("catalogoId", "catalogo_id", e.catalogo.singular, "vinculo", { vinculo: "catalogo" }),
        c("responsableId", "responsable_id", cfg.roles.cierre, "vinculo", { vinculo: "equipo" }),
        c("notas", "notas", "Notas", "textoLargo"),
      ],
    },
    pagos: {
      campoPrincipal: "concepto",
      campos: [
        c("concepto", "concepto", "Concepto", "texto", { requerido: true }),
        c("monto", "monto", "Monto", "moneda", { requerido: true }),
        c("vencimiento", "vencimiento", "Vencimiento", "fecha", { requerido: true }),
        c("estado", "estado", "Estado", "seleccion", { opciones: ESTADOS_PAGO }),
        c("fechaPago", "fecha_pago", "Fecha de pago", "fecha"),
        c("metodo", "metodo", "Método", "seleccion", { opciones: cfg.ventas.metodosPago }),
        c("numero", "numero", "Número de cuota", "numero"),
        c("ventaId", "venta_id", e.ventas.singular, "vinculo", { vinculo: "ventas" }),
      ],
    },
    catalogo: {
      campoPrincipal: "nombre",
      campos: [
        c("nombre", "nombre", "Nombre", "texto", { requerido: true }),
        c("precio", "precio", "Precio", "moneda"),
        c("activo", "activo", "Activo", "casilla"),
        c("descripcion", "descripcion", "Descripción", "textoLargo"),
      ],
    },
    equipo: {
      campoPrincipal: "nombre",
      campos: [
        c("nombre", "nombre", "Nombre", "texto", { requerido: true }),
        c("rol", "rol", "Rol", "seleccion", {
          opciones: ROLES,
          etiquetasOpciones: Object.fromEntries(ROLES.map((r, i) => [r, rolesNombres[i]])),
          requerido: true,
        }),
        c("email", "email", "Email", "email"),
        c("telefono", "telefono", "Teléfono", "telefono"),
        c("activo", "activo", "Activo", "casilla"),
      ],
    },
  };

  const salida = {} as Esquema;
  for (const t of TABLAS) {
    const extras: CampoDef[] = (cfg.camposExtra[t] ?? []).map((x: CampoExtra) => ({
      clave: x.clave,
      columna: null,
      etiqueta: x.etiqueta,
      tipo: x.tipo,
      opciones: x.opciones,
      ayuda: x.ayuda,
      destacado: x.destacado,
      extra: true,
    }));
    salida[t] = {
      id: t,
      ...e[t],
      campoPrincipal: base[t].campoPrincipal,
      campos: [...base[t].campos, ...extras, ...comunes()],
    };
  }
  return salida;
}

/**
 * El rol se guarda como código funcional (cierre, prospeccion, seguimiento, admin) y se muestra con
 * el nombre del negocio. Estas funciones traducen en los dos sentidos.
 */
export const ROLES = ["cierre", "prospeccion", "seguimiento", "admin"] as const;
export type Rol = (typeof ROLES)[number];
export function nombreRol(cfg: Config, rol: string): string {
  if (rol === "admin") return "Administración";
  return (cfg.roles as Record<string, string>)[rol] ?? rol;
}
export function rolDesdeNombre(cfg: Config, nombre: string): Rol | null {
  if (nombre === "Administración" || nombre === "admin") return "admin";
  for (const r of ["cierre", "prospeccion", "seguimiento"] as const) {
    if (cfg.roles[r] === nombre || r === nombre) return r;
  }
  return null;
}
