/** Tipos de los registros tal como viajan entre servidor y navegador (claves en camelCase). */
export type Valor = string | number | boolean | null | string[] | undefined;

export interface RegistroBase {
  id: string;
  creado: string;
  actualizado: string;
  /** Campos extra definidos en crm.config.ts, aplanados al mismo nivel. */
  [clave: string]: Valor;
}

export interface Lead extends RegistroBase {
  nombre: string;
  etapa: string;
  email: string | null;
  telefono: string | null;
  fuente: string | null;
  interes: number | null;
  catalogoId: string | null;
  responsableId: string | null;
  ultimoContacto: string | null;
  notas: string | null;
}
export interface Cita extends RegistroBase {
  titulo: string;
  inicio: string;
  duracionMin: number;
  estado: string;
  resultado: string | null;
  leadId: string | null;
  clienteId: string | null;
  responsableId: string | null;
  link: string | null;
  notas: string | null;
}
export interface Cliente extends RegistroBase {
  nombre: string;
  estado: string | null;
  progreso: number;
  email: string | null;
  telefono: string | null;
  catalogoId: string | null;
  responsableId: string | null;
  leadId: string | null;
  fechaInicio: string | null;
  notas: string | null;
}
export interface Venta extends RegistroBase {
  concepto: string;
  monto: number;
  cuotas: number;
  estado: string;
  fecha: string;
  clienteId: string | null;
  catalogoId: string | null;
  responsableId: string | null;
  notas: string | null;
}
export interface Pago extends RegistroBase {
  concepto: string;
  monto: number;
  vencimiento: string;
  estado: string;
  fechaPago: string | null;
  metodo: string | null;
  numero: number | null;
  ventaId: string | null;
}
export interface ItemCatalogo extends RegistroBase {
  nombre: string;
  precio: number | null;
  activo: boolean;
  descripcion: string | null;
}
export interface Miembro extends RegistroBase {
  nombre: string;
  rol: "cierre" | "prospeccion" | "seguimiento" | "admin";
  email: string | null;
  telefono: string | null;
  activo: boolean;
}

export interface RegistrosPorTabla {
  leads: Lead[];
  citas: Cita[];
  clientes: Cliente[];
  ventas: Venta[];
  pagos: Pago[];
  catalogo: ItemCatalogo[];
  equipo: Miembro[];
}

export type Origen = "sistema" | "externo" | "agente" | "whatsapp";

export interface EntradaActividad {
  id: number;
  fecha: string;
  tabla: string;
  registroId: string;
  operacion: "crear" | "editar" | "eliminar";
  campos: string[];
  origen: Origen;
  usuarioId: string | null;
  resumen: string | null;
}

export interface Adjunto {
  id: string;
  tabla: string;
  registroId: string;
  nombre: string;
  tipo: string;
  tamano: number;
  creado: string;
}

/** Evento que el servidor manda por Server-Sent Events. */
export type EventoCambio =
  | { tipo: "cambio"; tabla: keyof RegistrosPorTabla; op: "crear" | "editar"; registro: RegistroBase; actividad: EntradaActividad | null }
  | { tipo: "cambio"; tabla: keyof RegistrosPorTabla; op: "eliminar"; id: string; actividad: EntradaActividad | null };

export type Resultado<T> = { ok: true; datos: T } | { ok: false; error: string; campo?: string };
