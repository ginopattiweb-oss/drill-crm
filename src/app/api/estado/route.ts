import { consulta } from "@/servidor/db";
import { estadoTiempoReal } from "@/servidor/eventos";
import { responder } from "@/servidor/api";

export const dynamic = "force-dynamic";

/** Estado de la base para el módulo Sistema. */
export async function GET() {
  return responder(async () => {
    const t0 = performance.now();
    const r = await consulta(
      `select pg_database_size(current_database())::bigint as tamano, version() as version,
              (select count(*) from actividad)::int as cambios,
              (select max(fecha) from actividad) as ultimo_cambio`,
    );
    const latencia = Math.round(performance.now() - t0);
    const url = process.env.DATABASE_URL ?? "";
    return {
      proveedor: /neon\.tech/.test(url) ? "Neon" : /localhost|127\.0\.0\.1/.test(url) ? "Postgres local" : "Postgres",
      tamanoBytes: r.rows[0].tamano as number,
      version: String(r.rows[0].version).split(" ").slice(0, 2).join(" "),
      cambiosRegistrados: r.rows[0].cambios as number,
      ultimoCambio: r.rows[0].ultimo_cambio as string | null,
      latenciaMs: latencia,
      directa: Boolean(process.env.DATABASE_URL_UNPOOLED),
      tiempoReal: estadoTiempoReal(),
    };
  });
}
