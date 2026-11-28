/**
 * Crea o actualiza un usuario del equipo con acceso al sistema.
 * Uso: npm run usuario -- --email ana@negocio.com --nombre "Ana Pérez" --rol cierre --clave "unaClaveSegura"
 * Roles: cierre, prospeccion, seguimiento, admin.
 */
import "./_entorno";
import { parseArgs } from "node:util";
import { hashClave } from "../src/lib/firma";
import { pool } from "../src/servidor/db";

const { values } = parseArgs({
  options: { email: { type: "string" }, nombre: { type: "string" }, rol: { type: "string", default: "cierre" }, clave: { type: "string" } },
});

async function main() {
  const { email, nombre, rol, clave } = values;
  if (!email || !clave || clave.length < 8) {
    console.error("Faltan datos. Necesito --email y --clave (8 caracteres o más). Opcionales: --nombre y --rol.");
    process.exit(1);
  }
  if (!["cierre", "prospeccion", "seguimiento", "admin"].includes(rol!)) {
    console.error("Rol inválido. Usá: cierre, prospeccion, seguimiento o admin.");
    process.exit(1);
  }
  const db = pool();
  await db.query("begin");
  await db.query("select set_config('crm.origen', 'sistema', true)");
  const r = await db.query(
    `insert into equipo (nombre, email, rol, clave_hash, activo) values ($1, lower($2), $3, $4, true)
     on conflict (email) do update set clave_hash = excluded.clave_hash, rol = excluded.rol, nombre = coalesce($1, equipo.nombre), activo = true
     returning id, (xmax = 0) as nuevo`,
    [nombre ?? email.split("@")[0], email, rol, hashClave(clave)],
  );
  await db.query("commit");
  console.log(r.rows[0].nuevo ? `Usuario creado: ${email}` : `Usuario actualizado: ${email}`);
  await db.end();
}

main().catch((e) => {
  console.error("Error:", (e as Error).message);
  process.exit(1);
});
