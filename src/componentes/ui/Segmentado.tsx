"use client";
import { motion } from "motion/react";
import { useId } from "react";
import clsx from "clsx";
import { resorteIndicador } from "./movimiento";

/** Selector segmentado con indicador que se desliza con resorte. */
export function Segmentado<T extends string>({ opciones, valor, onCambio, etiqueta }: {
  opciones: { valor: T; texto: string }[];
  valor: T;
  onCambio: (v: T) => void;
  etiqueta: string;
}) {
  const id = useId();
  return (
    <div role="tablist" aria-label={etiqueta} className="relative inline-flex rounded-control bg-white/[0.05] p-1 border border-lila/15">
      {opciones.map((o) => (
        <button
          key={o.valor}
          role="tab"
          aria-selected={valor === o.valor}
          onClick={() => onCambio(o.valor)}
          className={clsx("relative z-[1] h-9 min-w-[44px] px-3.5 text-[13px] rounded-[9px] transition-colors", valor === o.valor ? "text-white" : "text-texto-2 hover:text-texto")}
        >
          {valor === o.valor && (
            <motion.span layoutId={`seg-${id}`} transition={resorteIndicador} className="absolute inset-0 -z-[1] rounded-[9px] bg-violeta/55 shadow-[0_6px_20px_-8px_rgba(155,43,255,.9)]" />
          )}
          {o.texto}
        </button>
      ))}
    </div>
  );
}
