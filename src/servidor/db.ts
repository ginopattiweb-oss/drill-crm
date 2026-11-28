import "server-only";
import pg from "pg";
import type { Origen } from "@/tipos";

/**
 * Conexión a Postgres (Neon en producción). Un único pool por proceso, guardado en globalThis
 * para sobrevivir al hot reload de desarrollo.
 */
pg.types.setTypeParser(1082, (v) => v); // date -> "2026-11-28"
pg.types.setTypeParser(1700, (v) => (v === null ? null : Number(v))); // numeric -> number
pg.types.setTypeParser(20, (v) => Number(v)); // bigint -> number
pg.types.setTypeParser(1184, (v) => new Date(v).toISOString()); // timestamptz -> ISO

const g = globalThis as unknown as { __crmPool?: pg.Pool };

export function urlBase(): string {
  const url = process.env.DATABASE_URL;
  if (!url) throw new ErrorConfig("Falta DATABASE_URL en .env.local. Seguí la guía docs/neon.md.");
  return url;
}

export class ErrorConfig extends Error {}

function ssl(url: string) {
  return /localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: true };
}

export function pool(): pg.Pool {
  if (!g.__crmPool) {
    const url = urlBase();
    g.__crmPool = new pg.Pool({ connectionString: url, ssl: ssl(url), max: 5, idleTimeoutMillis: 20_000 });
  }
  return g.__crmPool;
}

/** Cliente dedicado (sin pooler) para LISTEN. Lo usa solo la ruta de eventos. */
export function clienteDirecto(): pg.Client {
  const url = process.env.DATABASE_URL_UNPOOLED || urlBase();
  return new pg.Client({ connectionString: url, ssl: ssl(url) });
}

export async function consulta<T extends pg.QueryResultRow = pg.QueryResultRow>(sql: string, params: unknown[] = []) {
  return pool().query<T>(sql, params);
}

export interface Contexto {
  origen: Origen;
  usuarioId?: string | null;
}

/**
 * Corre una escritura dentro de una transacción marcada con su origen, para que el trigger
 * de actividad sepa quién hizo el cambio (sistema, agente, whatsapp).
 */
export async function transaccion<T>(ctx: Contexto, fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await pool().connect();
  try {
    await c.query("begin");
    await c.query("select set_config('crm.origen', $1, true), set_config('crm.usuario', $2, true)", [
      ctx.origen,
      ctx.usuarioId ?? "",
    ]);
    const r = await fn(c);
    await c.query("commit");
    return r;
  } catch (e) {
    await c.query("rollback").catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}
