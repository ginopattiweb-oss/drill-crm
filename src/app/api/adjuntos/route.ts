import { z } from "zod";
import { consulta, transaccion } from "@/servidor/db";
import { esTabla, ErrorValidacion } from "@/servidor/repositorio";
import { responder, usuarioActual } from "@/servidor/api";

/** Límite de tamaño por archivo. Los archivos viven en Postgres (bytea), así que conviene que sean livianos. */
const MAX_BYTES = 4 * 1024 * 1024;
const TIPOS = ["application/pdf", "image/png", "image/jpeg", "image/webp"];

const COLUMNAS = "id, tabla, registro_id as \"registroId\", nombre, tipo, tamano, creado";

export async function GET(req: Request) {
  const u = new URL(req.url);
  return responder(async () => {
    const tabla = u.searchParams.get("tabla") ?? "";
    const id = z.uuid().parse(u.searchParams.get("id"));
    if (!esTabla(tabla)) throw new ErrorValidacion("Tabla desconocida.");
    const r = await consulta(`select ${COLUMNAS} from adjuntos where tabla = $1 and registro_id = $2 order by creado desc`, [tabla, id]);
    return r.rows;
  });
}

export async function POST(req: Request) {
  return responder(async () => {
    const form = await req.formData();
    const tabla = String(form.get("tabla") ?? "");
    const id = z.uuid().parse(form.get("id"));
    const archivo = form.get("archivo");
    if (!esTabla(tabla)) throw new ErrorValidacion("Tabla desconocida.");
    if (!(archivo instanceof File)) throw new ErrorValidacion("No llegó ningún archivo.");
    if (!TIPOS.includes(archivo.type)) throw new ErrorValidacion("Solo se aceptan PDF, PNG, JPG o WEBP.");
    if (archivo.size > MAX_BYTES) throw new ErrorValidacion("El archivo supera los 4 MB. Comprimilo y volvé a subirlo.");
    const datos = Buffer.from(await archivo.arrayBuffer());
    return transaccion({ origen: "sistema", usuarioId: await usuarioActual() }, async (c) => {
      const r = await c.query(
        `insert into adjuntos (tabla, registro_id, nombre, tipo, tamano, datos) values ($1,$2,$3,$4,$5,$6) returning ${COLUMNAS}`,
        [tabla, id, archivo.name.slice(0, 200), archivo.type, archivo.size, datos],
      );
      return r.rows[0];
    });
  }, 201);
}
