import "server-only";
import type pg from "pg";
import { z } from "zod";
import { esquema, TABLAS, type CampoDef, type Tabla } from "@/config";
import type { RegistroBase, RegistrosPorTabla } from "@/tipos";
import { consulta, transaccion, type Contexto } from "./db";

/**
 * Lectura y escritura genérica de cualquier tabla, guiada por el esquema.
 * Las acciones de negocio (acciones/*.ts) se apoyan en estas funciones.
 */

export function esTabla(t: string): t is Tabla {
  return (TABLAS as readonly string[]).includes(t);
}

const COLUMNAS_OCULTAS = new Set(["clave_hash", "extra"]);

export function filaARegistro(tabla: Tabla, fila: Record<string, unknown>): RegistroBase {
  const def = esquema[tabla];
  const salida: Record<string, unknown> = {};
  const porColumna = new Map(def.campos.filter((c) => c.columna).map((c) => [c.columna as string, c.clave]));
  for (const [col, val] of Object.entries(fila)) {
    if (COLUMNAS_OCULTAS.has(col)) continue;
    salida[col === "id" ? "id" : (porColumna.get(col) ?? aCamel(col))] = val;
  }
  const extra = (fila.extra ?? {}) as Record<string, unknown>;
  for (const [k, v] of Object.entries(extra)) if (!(k in salida)) salida[k] = v;
  return salida as RegistroBase;
}

function aCamel(s: string) {
  return s.replace(/_([a-z])/g, (_, l: string) => l.toUpperCase());
}

const fechaRe = /^\d{4}-\d{2}-\d{2}$/;

function validadorCampo(c: CampoDef): z.ZodType {
  const vacio = z.union([z.literal(""), z.null()]).transform(() => null);
  switch (c.tipo) {
    case "texto":
    case "telefono":
      return z.string().trim().max(500).nullable().or(vacio);
    case "textoLargo":
      return z.string().max(20000).nullable().or(vacio);
    case "email":
      return z.email("El email no tiene un formato válido").nullable().or(vacio);
    case "url":
      return z.url("El link tiene que empezar con http:// o https://").nullable().or(vacio);
    case "numero":
      return z.number().finite().nullable();
    case "moneda":
      return z.number().finite().min(0, "El monto no puede ser negativo").nullable();
    case "porcentaje":
      return z.number().min(0).max(100).nullable();
    case "valoracion":
      return z.number().int().min(0).max(5).nullable();
    case "fecha":
      return z.string().regex(fechaRe, "Usá el formato AAAA-MM-DD").nullable().or(vacio);
    case "fechaHora":
      return z.iso.datetime({ offset: true }).nullable();
    case "seleccion":
      return c.opciones?.length
        ? z.enum(c.opciones as [string, ...string[]], `Elegí una opción válida para ${c.etiqueta}`).nullable().or(vacio)
        : z.string().nullable();
    case "multiple":
      return z.array(c.opciones?.length ? z.enum(c.opciones as [string, ...string[]]) : z.string());
    case "casilla":
      return z.boolean();
    case "vinculo":
      return z.uuid("Vínculo inválido").nullable().or(vacio);
  }
}

export class ErrorValidacion extends Error {
  constructor(
    mensaje: string,
    public campo?: string,
  ) {
    super(mensaje);
  }
}

interface FilaPreparada {
  columnas: Record<string, unknown>;
  extra: Record<string, unknown>;
}

export function prepararDatos(tabla: Tabla, datos: Record<string, unknown>, modo: "crear" | "editar"): FilaPreparada {
  const def = esquema[tabla];
  const columnas: Record<string, unknown> = {};
  const extra: Record<string, unknown> = {};
  for (const [clave, valor] of Object.entries(datos)) {
    if (clave === "id") continue;
    const campo = def.campos.find((c) => c.clave === clave);
    if (!campo) throw new ErrorValidacion(`El campo "${clave}" no existe en ${def.plural}.`, clave);
    if (campo.soloLectura) continue;
    const r = validadorCampo(campo).safeParse(valor);
    if (!r.success) throw new ErrorValidacion(`${campo.etiqueta}: ${r.error.issues[0]?.message ?? "valor inválido"}`, clave);
    if (campo.extra) extra[clave] = r.data;
    else columnas[campo.columna as string] = r.data;
  }
  if (modo === "crear") {
    for (const c of def.campos) {
      if (!c.requerido || c.soloLectura) continue;
      const v = c.extra ? extra[c.clave] : columnas[c.columna as string];
      if (v === undefined || v === null || v === "") throw new ErrorValidacion(`Falta completar ${c.etiqueta}.`, c.clave);
    }
  }
  return { columnas, extra };
}

type Ejecutor = Pick<pg.PoolClient, "query">;

export async function listarTabla<T extends Tabla>(tabla: T): Promise<RegistrosPorTabla[T]> {
  const orden = tabla === "citas" ? "inicio" : tabla === "pagos" ? "vencimiento" : "creado desc";
  const r = await consulta(`select * from ${tabla} order by ${orden}`);
  return r.rows.map((f) => filaARegistro(tabla, f)) as RegistrosPorTabla[T];
}

export async function listarTodo(): Promise<RegistrosPorTabla> {
  const pares = await Promise.all(TABLAS.map(async (t) => [t, await listarTabla(t)] as const));
  return Object.fromEntries(pares) as unknown as RegistrosPorTabla;
}

export async function obtenerRegistro(tabla: Tabla, id: string, c?: Ejecutor): Promise<RegistroBase | null> {
  const r = await (c ?? { query: consulta }).query(`select * from ${tabla} where id = $1`, [id]);
  return r.rows[0] ? filaARegistro(tabla, r.rows[0]) : null;
}

export async function insertar(c: Ejecutor, tabla: Tabla, datos: Record<string, unknown>): Promise<RegistroBase> {
  const { columnas, extra } = prepararDatos(tabla, datos, "crear");
  const cols = [...Object.keys(columnas), "extra"];
  const vals = [...Object.values(columnas), JSON.stringify(extra)];
  const r = await c.query(
    `insert into ${tabla} (${cols.join(", ")}) values (${cols.map((_, i) => `$${i + 1}`).join(", ")}) returning *`,
    vals,
  );
  return filaARegistro(tabla, r.rows[0]);
}

export async function actualizar(c: Ejecutor, tabla: Tabla, id: string, datos: Record<string, unknown>): Promise<RegistroBase> {
  const { columnas, extra } = prepararDatos(tabla, datos, "editar");
  const sets: string[] = [];
  const vals: unknown[] = [];
  for (const [col, v] of Object.entries(columnas)) {
    vals.push(v);
    sets.push(`${col} = $${vals.length}`);
  }
  if (Object.keys(extra).length) {
    vals.push(JSON.stringify(extra));
    sets.push(`extra = extra || $${vals.length}::jsonb`);
  }
  if (!sets.length) {
    const actual = await obtenerRegistro(tabla, id, c);
    if (!actual) throw new ErrorValidacion("El registro ya no existe.");
    return actual;
  }
  vals.push(id);
  const r = await c.query(`update ${tabla} set ${sets.join(", ")} where id = $${vals.length} returning *`, vals);
  if (!r.rows[0]) throw new ErrorValidacion("El registro ya no existe. Puede que alguien lo haya eliminado.");
  return filaARegistro(tabla, r.rows[0]);
}

export async function borrar(c: Ejecutor, tabla: Tabla, id: string): Promise<void> {
  const r = await c.query(`delete from ${tabla} where id = $1`, [id]);
  if (!r.rowCount) throw new ErrorValidacion("El registro ya no existe.");
}

/** Crear, editar y eliminar genérico, cada uno en su propia transacción con origen. */
export const crearRegistro = (ctx: Contexto, tabla: Tabla, datos: Record<string, unknown>) =>
  transaccion(ctx, (c) => insertar(c, tabla, datos));
export const editarRegistro = (ctx: Contexto, tabla: Tabla, id: string, datos: Record<string, unknown>) =>
  transaccion(ctx, (c) => actualizar(c, tabla, id, datos));
export const eliminarRegistro = (ctx: Contexto, tabla: Tabla, id: string) => transaccion(ctx, (c) => borrar(c, tabla, id));
