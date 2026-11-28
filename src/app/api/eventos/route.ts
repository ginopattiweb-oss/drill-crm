import { suscribir } from "@/servidor/eventos";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
/** En Vercel la función vive hasta 300 s; el navegador se reconecta solo. */
export const maxDuration = 300;

export async function GET(req: Request) {
  const codificar = new TextEncoder();
  let cancelar: (() => void) | null = null;
  let latido: ReturnType<typeof setInterval> | null = null;
  let corte: ReturnType<typeof setTimeout> | null = null;

  const flujo = new ReadableStream({
    async start(ctrl) {
      const enviar = (evento: string, datos: unknown) => {
        try {
          ctrl.enqueue(codificar.encode(`event: ${evento}\ndata: ${JSON.stringify(datos)}\n\n`));
        } catch {
          /* el cliente ya se fue */
        }
      };
      const cerrar = () => {
        cancelar?.();
        if (latido) clearInterval(latido);
        if (corte) clearTimeout(corte);
        try {
          ctrl.close();
        } catch {
          /* ya cerrado */
        }
      };
      try {
        cancelar = await suscribir((e) => enviar("cambio", e));
      } catch (e) {
        enviar("error", { mensaje: (e as Error).message });
        cerrar();
        return;
      }
      ctrl.enqueue(codificar.encode("retry: 3000\n\n"));
      enviar("listo", { hora: new Date().toISOString() });
      latido = setInterval(() => {
        try {
          ctrl.enqueue(codificar.encode(`: latido\n\n`));
        } catch {
          cerrar();
        }
      }, 20_000);
      // Antes de que la plataforma corte la función, avisamos para que el navegador renueve.
      corte = setTimeout(() => {
        enviar("renovar", {});
        cerrar();
      }, (maxDuration - 15) * 1000);
      req.signal.addEventListener("abort", cerrar);
    },
    cancel() {
      cancelar?.();
      if (latido) clearInterval(latido);
      if (corte) clearTimeout(corte);
    },
  });

  return new Response(flujo, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
