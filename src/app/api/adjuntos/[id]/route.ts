import { z } from "zod";
import { consulta } from "@/servidor/db";
import { responder } from "@/servidor/api";

export async function GET(_: Request, ctx: RouteContext<"/api/adjuntos/[id]">) {
  const { id } = await ctx.params;
  const ok = z.uuid().safeParse(id);
  if (!ok.success) return new Response("No encontrado", { status: 404 });
  const r = await consulta("select nombre, tipo, datos from adjuntos where id = $1", [id]);
  const a = r.rows[0];
  if (!a) return new Response("No encontrado", { status: 404 });
  return new Response(new Uint8Array(a.datos as Buffer), {
    headers: {
      "Content-Type": a.tipo,
      "Content-Disposition": `inline; filename="${encodeURIComponent(a.nombre)}"`,
      "Cache-Control": "private, max-age=3600",
    },
  });
}

export async function DELETE(_: Request, ctx: RouteContext<"/api/adjuntos/[id]">) {
  return responder(async () => {
    const { id } = await ctx.params;
    await consulta("delete from adjuntos where id = $1", [z.uuid().parse(id)]);
    return { id };
  });
}
