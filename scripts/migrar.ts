/**
 * Aplica las migraciones SQL de /migraciones en orden. Es idempotente: cada archivo se aplica una vez.
 * Uso: npm run db:migrar            (aplica lo pendiente)
 *      npm run db:migrar -- --reset (BORRA todas las tablas del CRM y vuelve a crearlas)
 */
import "./_entorno";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL!;
const cliente = new pg.Client({ connectionString: url, ssl: /localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: true } });

async function main() {
  await cliente.connect();
  if (process.argv.includes("--reset")) {
    console.log("Borrando tablas del CRM...");
    await cliente.query(`drop table if exists actividad, adjuntos, pagos, ventas, citas, clientes, leads, catalogo, equipo, _migraciones cascade;
      drop function if exists crm_registrar_cambio, crm_tocar_actualizado cascade;`);
  }
  await cliente.query("create table if not exists _migraciones (nombre text primary key, aplicada timestamptz not null default now())");
  const hechas = new Set((await cliente.query("select nombre from _migraciones")).rows.map((r) => r.nombre as string));
  const archivos = readdirSync("migraciones").filter((f) => f.endsWith(".sql")).sort();
  let n = 0;
  for (const f of archivos) {
    if (hechas.has(f)) continue;
    console.log(`Aplicando ${f}`);
    await cliente.query("begin");
    try {
      await cliente.query(readFileSync(join("migraciones", f), "utf8"));
      await cliente.query("insert into _migraciones (nombre) values ($1)", [f]);
      await cliente.query("commit");
      n++;
    } catch (e) {
      await cliente.query("rollback");
      throw e;
    }
  }
  console.log(n ? `Listo: ${n} migración(es) aplicada(s).` : "La base ya estaba al día.");
  await cliente.end();
}

main().catch((e) => {
  console.error("Error al migrar:", (e as Error).message);
  process.exit(1);
});
