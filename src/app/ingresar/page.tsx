import { config } from "@/config";
import { Aurora } from "@/componentes/os/Aurora";
import { FormIngreso } from "./FormIngreso";

export const metadata = { title: `Ingresar · ${config.marca.nombreSistema}` };

export default function Ingresar() {
  return (
    <>
      <Aurora activa />
      <main className="relative z-10 min-h-dvh grid place-items-center px-4">
        <div className="ventana w-full max-w-[400px] !rounded-[26px] p-8">
          <div className="flex items-center gap-2.5 mb-8">
            <span className="size-7 rounded-[9px] bg-gradient-to-br from-violeta to-magenta shadow-[0_0_24px_-4px_rgba(242,57,255,.8)]" aria-hidden />
            <span className="text-[15px] font-semibold tracking-[-0.02em]">{config.marca.nombreSistema}</span>
          </div>
          <h1 className="titulo">Hola de nuevo</h1>
          <p className="etiqueta mt-2 mb-7">Ingresá para ver lo que está pasando en {config.marca.negocio}.</p>
          <FormIngreso />
        </div>
      </main>
    </>
  );
}
