/**
 * Métricas del negocio. Funciones puras sobre los registros: las usa la interfaz (que calcula
 * todo en el navegador, instantáneo) y las va a usar el agente (vía servidor/lecturas.ts).
 */
import { config, ESTADO_PAGO_VENCIDO } from "@/config";
import type { Cita, Pago, RegistrosPorTabla, Venta } from "@/tipos";
import { diasEntre, fechaLocal, hoyISO, lunesDe, mesDe, sumarDias, sumarMeses } from "./fechas";

export function estadoPago(p: Pago, hoy = hoyISO()): string {
  return p.estado === "Pendiente" && p.vencimiento < hoy ? ESTADO_PAGO_VENCIDO : p.estado;
}

export const esVencido = (p: Pago, hoy = hoyISO()) => estadoPago(p, hoy) === ESTADO_PAGO_VENCIDO;

const suma = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const fechaCita = (c: Cita) => fechaLocal(new Date(c.inicio));

export function etapaGanadaId() {
  return config.pipeline.etapas.find((e) => e.tipo === "ganada")!.id;
}
export function etapaPerdidaId() {
  return config.pipeline.etapas.find((e) => e.tipo === "perdida")?.id;
}

export function ventasDelMes(r: RegistrosPorTabla, mes: string): Venta[] {
  return r.ventas.filter((v) => v.estado !== "Cancelada" && mesDe(v.fecha) === mes);
}

export function cobradoEnMes(r: RegistrosPorTabla, mes: string) {
  return suma(r.pagos.filter((p) => p.estado === "Pagado" && p.fechaPago && mesDe(p.fechaPago) === mes).map((p) => p.monto));
}

export function proyectadoEnMes(r: RegistrosPorTabla, mes: string) {
  return suma(r.pagos.filter((p) => p.estado !== "Pagado" && mesDe(p.vencimiento) === mes).map((p) => p.monto));
}

export function serieMensual(r: RegistrosPorTabla, meses = 6, hoy = hoyISO()) {
  const actual = mesDe(hoy);
  return Array.from({ length: meses }, (_, i) => {
    const mes = sumarMeses(actual, i - meses + 1);
    return {
      mes,
      vendido: suma(ventasDelMes(r, mes).map((v) => v.monto)),
      cobrado: cobradoEnMes(r, mes),
      proyectado: proyectadoEnMes(r, mes),
    };
  });
}

export function resumenInicio(r: RegistrosPorTabla, hoy = hoyISO()) {
  const mes = mesDe(hoy);
  const mesAnterior = sumarMeses(mes, -1);
  const ingresosMes = suma(ventasDelMes(r, mes).map((v) => v.monto));
  const ingresosAnterior = suma(ventasDelMes(r, mesAnterior).map((v) => v.monto));
  const variacion = ingresosAnterior > 0 ? ((ingresosMes - ingresosAnterior) / ingresosAnterior) * 100 : null;
  const pendientes = r.pagos.filter((p) => p.estado !== "Pagado");
  const vencidos = pendientes.filter((p) => p.vencimiento < hoy).sort((a, b) => a.vencimiento.localeCompare(b.vencimiento));
  const citasHoy = r.citas
    .filter((c) => fechaCita(c) === hoy && c.estado !== "Cancelada")
    .sort((a, b) => a.inicio.localeCompare(b.inicio));
  const ahora = new Date().toISOString();
  const citasPorDelante = citasHoy.filter((c) => c.estado === "Agendada" && c.inicio >= ahora);
  const realizadasMes = r.citas.filter((c) => c.estado === "Realizada" && mesDe(fechaCita(c)) === mes).length;
  const cierresMes = ventasDelMes(r, mes).length;
  return {
    mes,
    ingresosMes,
    ingresosAnterior,
    variacion,
    serie: serieMensual(r, 6, hoy),
    cobradoMes: cobradoEnMes(r, mes),
    porCobrar: suma(pendientes.map((p) => p.monto)),
    citasHoy,
    citasPorDelante,
    tasaCierre: realizadasMes ? Math.min(100, (cierresMes / realizadasMes) * 100) : 0,
    vencidos,
    montoVencido: suma(vencidos.map((p) => p.monto)),
  };
}

/** Embudo: leads, leads con cita, ventas, ventas con al menos un cobro. */
export function embudo(r: RegistrosPorTabla) {
  const leadsConCita = new Set(r.citas.map((c) => c.leadId).filter(Boolean));
  const ventas = r.ventas.filter((v) => v.estado !== "Cancelada");
  const ventasCobradas = new Set(r.pagos.filter((p) => p.estado === "Pagado").map((p) => p.ventaId));
  const tramos = [
    { id: "leads", nombre: config.entidades.leads.plural, valor: r.leads.length },
    { id: "citas", nombre: `Con ${config.entidades.citas.singular.toLowerCase()}`, valor: r.leads.filter((l) => leadsConCita.has(l.id)).length },
    { id: "ventas", nombre: config.entidades.ventas.plural, valor: ventas.length },
    { id: "cobrado", nombre: "Cobradas", valor: ventas.filter((v) => ventasCobradas.has(v.id)).length },
  ];
  return tramos.map((t, i) => ({
    ...t,
    conversion: i === 0 || !tramos[i - 1].valor ? null : (t.valor / tramos[i - 1].valor) * 100,
  }));
}

export function rankingCierre(r: RegistrosPorTabla, mes = mesDe(hoyISO())) {
  const ventas = ventasDelMes(r, mes);
  return r.equipo
    .filter((m) => m.rol === "cierre" && m.activo)
    .map((m) => {
      const propias = ventas.filter((v) => v.responsableId === m.id);
      return { miembro: m, ingresos: suma(propias.map((v) => v.monto)), cierres: propias.length };
    })
    .sort((a, b) => b.ingresos - a.ingresos);
}

export function situacionCliente(r: RegistrosPorTabla, clienteId: string, hoy = hoyISO()) {
  const ventas = new Set(r.ventas.filter((v) => v.clienteId === clienteId).map((v) => v.id));
  const pagos = r.pagos.filter((p) => p.ventaId && ventas.has(p.ventaId));
  const vencidos = pagos.filter((p) => esVencido(p, hoy));
  return { pagos, vencidos, deuda: suma(vencidos.map((p) => p.monto)), alDia: vencidos.length === 0 };
}

export function metricasMiembro(r: RegistrosPorTabla, miembroId: string, hoy = hoyISO()) {
  const m = r.equipo.find((x) => x.id === miembroId);
  const mes = mesDe(hoy);
  const semanas = Array.from({ length: 8 }, (_, i) => sumarDias(lunesDe(hoy), (i - 7) * 7));
  const enSemana = (fecha: string, lunes: string) => fecha >= lunes && fecha < sumarDias(lunes, 7);
  if (!m) return null;
  if (m.rol === "cierre") {
    const citas = r.citas.filter((c) => c.responsableId === m.id && c.estado === "Realizada" && mesDe(fechaCita(c)) === mes);
    const ventas = ventasDelMes(r, mes).filter((v) => v.responsableId === m.id);
    const todas = r.ventas.filter((v) => v.responsableId === m.id && v.estado !== "Cancelada");
    return {
      tipo: "cierre" as const,
      citas: citas.length,
      cierres: ventas.length,
      tasa: citas.length ? Math.min(100, (ventas.length / citas.length) * 100) : 0,
      ingresos: suma(ventas.map((v) => v.monto)),
      serie: semanas.map((l) => suma(todas.filter((v) => enSemana(v.fecha, l)).map((v) => v.monto))),
    };
  }
  if (m.rol === "prospeccion") {
    const leads = r.leads.filter((l) => l.responsableId === m.id);
    const ids = new Set(leads.map((l) => l.id));
    const citas = r.citas.filter((c) => c.leadId && ids.has(c.leadId));
    return {
      tipo: "prospeccion" as const,
      leads: leads.length,
      citas: citas.length,
      serie: semanas.map((l) => leads.filter((x) => enSemana(x.creado.slice(0, 10), l)).length),
    };
  }
  const clientes = r.clientes.filter((c) => c.responsableId === m.id);
  return {
    tipo: "seguimiento" as const,
    clientes: clientes.length,
    progreso: clientes.length ? suma(clientes.map((c) => c.progreso)) / clientes.length : 0,
    serie: semanas.map((l) => r.citas.filter((c) => c.responsableId === m.id && enSemana(fechaCita(c), l)).length),
  };
}

export function diasSinContacto(ultimo: string | null, hoy = hoyISO()) {
  return ultimo ? diasEntre(ultimo, hoy) : null;
}
