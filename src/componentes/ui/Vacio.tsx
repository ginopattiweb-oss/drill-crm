import type { ReactNode } from "react";

/** Estado vacío que invita a actuar. */
export function Vacio({ titulo, texto, accion }: { titulo: string; texto: string; accion?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center text-center gap-2 py-12 px-6">
      <div className="size-10 rounded-full border border-lila/30 grid place-items-center mb-2">
        <span className="size-1.5 rounded-full bg-lila/70" />
      </div>
      <p className="text-[15px] text-texto font-medium">{titulo}</p>
      <p className="text-[13px] text-texto-2 max-w-sm">{texto}</p>
      {accion ? <div className="mt-3">{accion}</div> : null}
    </div>
  );
}
