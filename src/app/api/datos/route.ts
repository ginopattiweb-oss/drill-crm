import { listarTodo } from "@/servidor/repositorio";
import { actividadReciente } from "@/servidor/lecturas";
import { responder, usuarioActual } from "@/servidor/api";

export const dynamic = "force-dynamic";

/** Una sola solicitud al arrancar: todos los registros más la actividad reciente. */
export async function GET() {
  return responder(async () => {
    const [registros, actividad] = await Promise.all([listarTodo(), actividadReciente()]);
    return { registros, actividad, usuarioId: await usuarioActual(), servidor: new Date().toISOString() };
  });
}
