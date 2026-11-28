import { crearRegistro, esTabla, ErrorValidacion } from "@/servidor/repositorio";
import { responder, usuarioActual } from "@/servidor/api";

export async function POST(req: Request, ctx: RouteContext<"/api/registros/[tabla]">) {
  const { tabla } = await ctx.params;
  return responder(async () => {
    if (!esTabla(tabla)) throw new ErrorValidacion("Tabla desconocida.");
    const datos = (await req.json()) as Record<string, unknown>;
    return crearRegistro({ origen: "sistema", usuarioId: await usuarioActual() }, tabla, datos);
  }, 201);
}
