import "server-only";
import { esquema, type Tabla } from "@/config";
import * as M from "@/lib/metricas";
import type { RegistroBase } from "@/tipos";
import { consulta } from "./db";
import { filaAActividad } from "./eventos";
import { listarTabla, listarTodo, obtenerRegistro } from "./repositorio";

/**
 * Lecturas tipadas. Son las herramientas de consulta que va a usar el agente de IA:
 * cada función tiene un nombre y una descripción claros y devuelve datos planos en JSON.
 */

/** Lista todos los registros de una tabla. Para filtrar, pasá pares campo/valor exactos. */
export async function listar(tabla: Tabla, filtro: Record<string, string | number | boolean | null> = {}) {
  const todos = await listarTabla(tabla);
  return (todos as RegistroBase[]).filter((r) => Object.entries(filtro).every(([k, v]) => r[k] === v));
}

/** Busca texto en los campos de texto de todas las tablas (o de una). Sin distinguir mayúsculas ni tildes. */
export async function buscar(texto: string, tabla?: Tabla, limite = 20) {
  const norm = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const q = norm(texto);
  const todo = await listarTodo();
  const salida: { tabla: Tabla; registro: RegistroBase }[] = [];
  for (const [t, regs] of Object.entries(todo) as [Tabla, RegistroBase[]][]) {
    if (tabla && t !== tabla) continue;
    const camposTexto = esquema[t].campos.filter((c) => ["texto", "email", "telefono", "textoLargo"].includes(c.tipo));
    for (const r of regs) {
      if (camposTexto.some((c) => typeof r[c.clave] === "string" && norm(r[c.clave] as string).includes(q))) salida.push({ tabla: t, registro: r });
      if (salida.length >= limite) return salida;
    }
  }
  return salida;
}

/** Devuelve un registro por su id, o null si no existe. */
export const obtener = (tabla: Tabla, id: string) => obtenerRegistro(tabla, id);

/** Métricas del negocio: ingresos, cobranzas, citas de hoy, embudo y ranking del equipo. */
export async function metricas() {
  const r = await listarTodo();
  const resumen = M.resumenInicio(r);
  return {
    ...resumen,
    citasHoy: resumen.citasHoy.length,
    citasPorDelante: resumen.citasPorDelante.length,
    vencidos: resumen.vencidos.length,
    embudo: M.embudo(r),
    ranking: M.rankingCierre(r).map((x) => ({ nombre: x.miembro.nombre, ingresos: x.ingresos, cierres: x.cierres })),
  };
}

export async function actividadReciente(limite = 60) {
  const r = await consulta("select * from actividad order by id desc limit $1", [limite]);
  return r.rows.map(filaAActividad);
}
