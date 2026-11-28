import { z } from "zod";
import { editarRegistro, eliminarRegistro, esTabla, ErrorValidacion } from "@/servidor/repositorio";
import { responder, usuarioActual } from "@/servidor/api";

async function validar(ctx: RouteContext<"/api/registros/[tabla]/[id]">) {
  const { tabla, id } = await ctx.params;
  if (!esTabla(tabla)) throw new ErrorValidacion("Tabla desconocida.");
  return { tabla, id: z.uuid().parse(id) };
}

export async function PATCH(req: Request, ctx: RouteContext<"/api/registros/[tabla]/[id]">) {
  return responder(async () => {
    const { tabla, id } = await validar(ctx);
    const datos = (await req.json()) as Record<string, unknown>;
    return editarRegistro({ origen: "sistema", usuarioId: await usuarioActual() }, tabla, id, datos);
  });
}

export async function DELETE(_: Request, ctx: RouteContext<"/api/registros/[tabla]/[id]">) {
  return responder(async () => {
    const { tabla, id } = await validar(ctx);
    await eliminarRegistro({ origen: "sistema", usuarioId: await usuarioActual() }, tabla, id);
    return { id };
  });
}
