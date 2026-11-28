import "server-only";
import { z } from "zod";
import type pg from "pg";
import { config, ESTADOS_CITA } from "@/config";
import { hoyISO, sumarDias } from "@/lib/fechas";
import type { Cita, Cliente, Lead, Pago, RegistroBase, Venta } from "@/tipos";
import { transaccion, type Contexto } from "../db";
import { actualizar, ErrorValidacion, insertar, obtenerRegistro } from "../repositorio";

/**
 * Acciones de negocio.
 *
 * Cada acción tiene una descripción en lenguaje natural y un esquema Zod de entrada. La interfaz
 * las llama por /api/acciones/[nombre] y el agente de IA las va a usar como herramientas con el
 * mismo contrato (z.toJSONSchema(entrada) da el JSON Schema de la herramienta).
 */

export interface Accion<E extends z.ZodType, S> {
  descripcion: string;
  entrada: E;
  ejecutar: (ctx: Contexto, datos: z.output<E>) => Promise<S>;
}

function accion<E extends z.ZodType, S>(a: Accion<E, S>) {
  return a;
}

const id = z.uuid();
const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Usá el formato AAAA-MM-DD");
const instante = z.iso.datetime({ offset: true });

const etapaGanada = () => config.pipeline.etapas.find((e) => e.tipo === "ganada")!.id;

/** Divide un total en n cuotas que suman exacto (los centavos sobrantes van a la primera). */
export function dividirEnCuotas(total: number, n: number): number[] {
  const centavos = Math.round(total * 100);
  const base = Math.floor(centavos / n);
  const resto = centavos - base * n;
  return Array.from({ length: n }, (_, i) => (base + (i === 0 ? resto : 0)) / 100);
}

async function generarVenta(
  c: pg.PoolClient,
  d: {
    clienteId: string;
    catalogoId?: string | null;
    concepto: string;
    monto: number;
    cuotas: number;
    responsableId?: string | null;
    fecha?: string;
    primerVencimiento?: string;
    metodo?: string | null;
  },
) {
  const fechaVenta = d.fecha ?? hoyISO();
  const venta = (await insertar(c, "ventas", {
    concepto: d.concepto,
    monto: d.monto,
    estado: "Activa",
    fecha: fechaVenta,
    clienteId: d.clienteId,
    catalogoId: d.catalogoId ?? null,
    responsableId: d.responsableId ?? null,
  })) as Venta;
  await c.query("update ventas set cuotas = $1 where id = $2", [d.cuotas, venta.id]);
  venta.cuotas = d.cuotas;

  const montos = dividirEnCuotas(d.monto, d.cuotas);
  const suma = montos.reduce((a, b) => a + b, 0);
  if (Math.abs(suma - d.monto) > 0.001) throw new ErrorValidacion("Las cuotas no suman el monto total.");

  const primero = d.primerVencimiento ?? fechaVenta;
  const pagos: Pago[] = [];
  for (let i = 0; i < d.cuotas; i++) {
    const p = (await insertar(c, "pagos", {
      concepto: d.cuotas === 1 ? "Pago único" : `Cuota ${i + 1} de ${d.cuotas}`,
      monto: montos[i],
      vencimiento: sumarDias(primero, i * config.ventas.diasEntreCuotas),
      estado: "Pendiente",
      numero: i + 1,
      ventaId: venta.id,
      metodo: d.metodo ?? null,
    })) as Pago;
    pagos.push(p);
  }
  return { venta, pagos };
}

export const crearVenta = accion({
  descripcion: `Crea ${config.entidades.ventas.singular.toLowerCase()} para un ${config.entidades.clientes.singular.toLowerCase()} y genera sus ${config.entidades.pagos.plural.toLowerCase()} cada ${config.ventas.diasEntreCuotas} días. Las cuotas suman exactamente el monto total.`,
  entrada: z.object({
    clienteId: id,
    catalogoId: id.nullable().optional(),
    concepto: z.string().min(1).optional(),
    monto: z.number().positive("El monto tiene que ser mayor a cero"),
    cuotas: z.number().int().min(1).max(48),
    responsableId: id.nullable().optional(),
    fecha: fecha.optional(),
    primerVencimiento: fecha.optional(),
  }),
  ejecutar: (ctx, d) =>
    transaccion(ctx, async (c) => {
      const cliente = (await obtenerRegistro("clientes", d.clienteId, c)) as Cliente | null;
      if (!cliente) throw new ErrorValidacion(`El ${config.entidades.clientes.singular.toLowerCase()} no existe.`);
      let concepto = d.concepto;
      if (!concepto && d.catalogoId) concepto = ((await obtenerRegistro("catalogo", d.catalogoId, c))?.nombre as string) ?? undefined;
      return generarVenta(c, { ...d, concepto: concepto ?? config.entidades.ventas.singular });
    }),
});

export const convertirLeadEnCliente = accion({
  descripcion: `Convierte un ${config.entidades.leads.singular.toLowerCase()} en ${config.entidades.clientes.singular.toLowerCase()}: crea el ${config.entidades.clientes.singular.toLowerCase()}, la ${config.entidades.ventas.singular.toLowerCase()} con sus cuotas y pasa el ${config.entidades.leads.singular.toLowerCase()} a la etapa ganada.`,
  entrada: z.object({
    leadId: id,
    catalogoId: id.nullable().optional(),
    monto: z.number().positive("El monto tiene que ser mayor a cero"),
    cuotas: z.number().int().min(1).max(48),
    responsableId: id.nullable().optional(),
    seguimientoId: id.nullable().optional(),
    estadoCliente: z.string().optional(),
    primerVencimiento: fecha.optional(),
  }),
  ejecutar: (ctx, d) =>
    transaccion(ctx, async (c) => {
      const lead = (await obtenerRegistro("leads", d.leadId, c)) as Lead | null;
      if (!lead) throw new ErrorValidacion(`El ${config.entidades.leads.singular.toLowerCase()} no existe.`);
      const existente = await c.query("select id from clientes where lead_id = $1", [d.leadId]);
      if (existente.rowCount) throw new ErrorValidacion(`Este ${config.entidades.leads.singular.toLowerCase()} ya fue convertido.`);

      const catalogoId = d.catalogoId ?? lead.catalogoId;
      const cliente = (await insertar(c, "clientes", {
        nombre: lead.nombre,
        email: lead.email,
        telefono: lead.telefono,
        catalogoId,
        responsableId: d.seguimientoId ?? null,
        estado: d.estadoCliente ?? config.clientes.estados[0],
        progreso: 0,
        fechaInicio: hoyISO(),
      })) as Cliente;
      await c.query("update clientes set lead_id = $1 where id = $2", [lead.id, cliente.id]);
      cliente.leadId = lead.id;

      const item = catalogoId ? await obtenerRegistro("catalogo", catalogoId, c) : null;
      const { venta, pagos } = await generarVenta(c, {
        clienteId: cliente.id,
        catalogoId,
        concepto: (item?.nombre as string) ?? config.entidades.ventas.singular,
        monto: d.monto,
        cuotas: d.cuotas,
        responsableId: d.responsableId ?? lead.responsableId,
        primerVencimiento: d.primerVencimiento,
      });
      const leadNuevo = await actualizar(c, "leads", lead.id, { etapa: etapaGanada(), ultimoContacto: hoyISO() });
      return { cliente, venta, pagos, lead: leadNuevo as Lead };
    }),
});

export const registrarPago = accion({
  descripcion: `Marca ${config.entidades.pagos.singular.toLowerCase()} como pagada con la fecha de hoy y el método indicado. Si era la última pendiente, la ${config.entidades.ventas.singular.toLowerCase()} pasa a Pagada.`,
  entrada: z.object({
    pagoId: id,
    metodo: z.enum(config.ventas.metodosPago as [string, ...string[]]),
    fecha: fecha.optional(),
  }),
  ejecutar: (ctx, d) =>
    transaccion(ctx, async (c) => {
      const pago = (await obtenerRegistro("pagos", d.pagoId, c)) as Pago | null;
      if (!pago) throw new ErrorValidacion("El pago no existe.");
      if (pago.estado === "Pagado") throw new ErrorValidacion("Este pago ya estaba registrado.");
      const actualizado = (await actualizar(c, "pagos", pago.id, {
        estado: "Pagado",
        fechaPago: d.fecha ?? hoyISO(),
        metodo: d.metodo,
      })) as Pago;
      let venta: RegistroBase | null = null;
      if (pago.ventaId) {
        const r = await c.query("select count(*)::int as n from pagos where venta_id = $1 and estado <> 'Pagado'", [pago.ventaId]);
        if (r.rows[0].n === 0) venta = await actualizar(c, "ventas", pago.ventaId, { estado: "Pagada" });
      }
      return { pago: actualizado, venta: venta as Venta | null };
    }),
});

async function verificarHorario(c: pg.PoolClient, responsableId: string | null | undefined, inicio: string, duracion: number, excluir?: string) {
  if (!responsableId) return;
  const r = await c.query(
    `select titulo, inicio from citas
       where responsable_id = $1 and estado <> 'Cancelada' and ($4::uuid is null or id <> $4)
         and inicio < ($2::timestamptz + make_interval(mins => $3))
         and (inicio + make_interval(mins => duracion_min)) > $2::timestamptz
       limit 1`,
    [responsableId, inicio, duracion, excluir ?? null],
  );
  if (r.rowCount) {
    throw new ErrorValidacion(`El responsable ya tiene "${r.rows[0].titulo}" en ese horario. Elegí otro horario u otra persona.`, "inicio");
  }
}

export const agendarCita = accion({
  descripcion: `Agenda ${config.entidades.citas.genero === "f" ? "una" : "un"} ${config.entidades.citas.singular.toLowerCase()}. Verifica que el responsable no tenga otra en ese horario y actualiza el último contacto del ${config.entidades.leads.singular.toLowerCase()}.`,
  entrada: z.object({
    titulo: z.string().min(1).optional(),
    leadId: id.nullable().optional(),
    clienteId: id.nullable().optional(),
    responsableId: id.nullable().optional(),
    inicio: instante,
    duracionMin: z.number().int().min(5).max(600).optional(),
    link: z.string().optional(),
    notas: z.string().optional(),
  }),
  ejecutar: (ctx, d) =>
    transaccion(ctx, async (c) => {
      const duracion = d.duracionMin ?? config.citas.duracionMinutos;
      await verificarHorario(c, d.responsableId, d.inicio, duracion);
      let titulo = d.titulo;
      if (!titulo) {
        const quien = d.leadId
          ? await obtenerRegistro("leads", d.leadId, c)
          : d.clienteId
            ? await obtenerRegistro("clientes", d.clienteId, c)
            : null;
        titulo = `${config.entidades.citas.singular}${quien ? ` con ${quien.nombre as string}` : ""}`;
      }
      const cita = (await insertar(c, "citas", {
        titulo,
        inicio: d.inicio,
        duracionMin: duracion,
        estado: "Agendada",
        leadId: d.leadId ?? null,
        clienteId: d.clienteId ?? null,
        responsableId: d.responsableId ?? null,
        link: d.link ?? null,
        notas: d.notas ?? null,
      })) as Cita;
      if (d.leadId) await actualizar(c, "leads", d.leadId, { ultimoContacto: hoyISO() });
      return cita;
    }),
});

export const reagendarCita = accion({
  descripcion: `Cambia el horario de ${config.entidades.citas.genero === "f" ? "una" : "un"} ${config.entidades.citas.singular.toLowerCase()} existente, verificando que el responsable esté libre.`,
  entrada: z.object({ citaId: id, inicio: instante, duracionMin: z.number().int().min(5).max(600).optional() }),
  ejecutar: (ctx, d) =>
    transaccion(ctx, async (c) => {
      const cita = (await obtenerRegistro("citas", d.citaId, c)) as Cita | null;
      if (!cita) throw new ErrorValidacion("No existe.");
      const duracion = d.duracionMin ?? cita.duracionMin;
      await verificarHorario(c, cita.responsableId, d.inicio, duracion, cita.id);
      return (await actualizar(c, "citas", cita.id, { inicio: d.inicio, duracionMin: duracion, estado: "Agendada" })) as Cita;
    }),
});

export const cerrarCita = accion({
  descripcion: `Registra cómo terminó ${config.entidades.citas.genero === "f" ? "una" : "un"} ${config.entidades.citas.singular.toLowerCase()} (estado, resultado y notas) y actualiza la etapa y el último contacto del ${config.entidades.leads.singular.toLowerCase()}.`,
  entrada: z.object({
    citaId: id,
    estado: z.enum(ESTADOS_CITA.filter((e) => e !== "Agendada") as [string, ...string[]]),
    resultado: z.enum(config.citas.resultados as [string, ...string[]]).nullable().optional(),
    notas: z.string().optional(),
    etapaLead: z.enum(config.pipeline.etapas.map((e) => e.id) as [string, ...string[]]).optional(),
  }),
  ejecutar: (ctx, d) =>
    transaccion(ctx, async (c) => {
      const cita = (await obtenerRegistro("citas", d.citaId, c)) as Cita | null;
      if (!cita) throw new ErrorValidacion("No existe.");
      const cambios: Record<string, unknown> = { estado: d.estado };
      if (d.resultado !== undefined) cambios.resultado = d.resultado;
      if (d.notas !== undefined) cambios.notas = d.notas;
      const nueva = (await actualizar(c, "citas", cita.id, cambios)) as Cita;
      let lead: Lead | null = null;
      if (cita.leadId) {
        const cl: Record<string, unknown> = { ultimoContacto: hoyISO() };
        if (d.etapaLead) cl.etapa = d.etapaLead;
        lead = (await actualizar(c, "leads", cita.leadId, cl)) as Lead;
      }
      return { cita: nueva, lead };
    }),
});

/** Registro de todas las acciones. La ruta /api/acciones/[nombre] y el agente leen de acá. */
export const ACCIONES = {
  convertirLeadEnCliente,
  registrarPago,
  agendarCita,
  reagendarCita,
  cerrarCita,
  crearVenta,
} as const;

export type NombreAccion = keyof typeof ACCIONES;
