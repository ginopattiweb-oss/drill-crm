import { ACCIONES, type NombreAccion } from "@/servidor/acciones";
import type { Contexto } from "@/servidor/db";
import { ErrorValidacion } from "@/servidor/repositorio";
import { responder, usuarioActual } from "@/servidor/api";

type Ejecutable = { entrada: { parse: (x: unknown) => unknown }; ejecutar: (c: Contexto, d: never) => Promise<unknown> };

export async function POST(req: Request, ctx: RouteContext<"/api/acciones/[nombre]">) {
  const { nombre } = await ctx.params;
  return responder(async () => {
    if (!(nombre in ACCIONES)) throw new ErrorValidacion("Acción desconocida.");
    const a = ACCIONES[nombre as NombreAccion] as unknown as Ejecutable;
    const datos = a.entrada.parse(await req.json()) as never;
    return a.ejecutar({ origen: "sistema", usuarioId: await usuarioActual() }, datos);
  });
}
