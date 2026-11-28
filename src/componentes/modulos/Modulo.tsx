"use client";
import { motion } from "motion/react";
import { ViewTransition, type ReactNode } from "react";
import { useCRM } from "@/cliente/store";
import { cascada } from "../ui/movimiento";

/**
 * Envoltura común de cada módulo: transición de vista al navegar (sale 8 px y se desvanece,
 * el nuevo llega en cascada) y encabezado con título y acciones.
 */
export function Modulo({ titulo, subtitulo, acciones, children }: { titulo: string; subtitulo?: ReactNode; acciones?: ReactNode; children: ReactNode }) {
  const listo = useCRM((s) => s.listo);
  return (
    <ViewTransition enter="modulo" exit="modulo" default="none">
      <div className="px-4 md:px-8 pt-6 md:pt-8 pb-10 max-w-[1360px] mx-auto">
        <motion.header variants={cascada} initial="oculto" animate="visible" custom={0} className="flex flex-wrap items-end gap-4 mb-6 md:mb-8">
          <div className="min-w-0">
            <h1 className="titulo">{titulo}</h1>
            {subtitulo ? <p className="etiqueta mt-2 max-w-[70ch]">{subtitulo}</p> : null}
          </div>
          {acciones ? <div className="ml-auto flex flex-wrap items-center gap-2">{acciones}</div> : null}
        </motion.header>
        {listo ? children : null}
      </div>
    </ViewTransition>
  );
}

/** Elemento que entra en cascada con índice. */
export function Entra({ i = 0, className, children }: { i?: number; className?: string; children: ReactNode }) {
  return (
    <motion.div variants={cascada} initial="oculto" animate="visible" custom={i} className={className}>
      {children}
    </motion.div>
  );
}
