"use client";
import * as D from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { resortePanel } from "./movimiento";

/** Diálogo centrado de vidrio flotante. Atrapa y devuelve el foco (Radix). */
export function Dialogo({ abierto, onCerrar, titulo, descripcion, children, ancho = 520 }: {
  abierto: boolean;
  onCerrar: () => void;
  titulo: string;
  descripcion?: string;
  children: ReactNode;
  ancho?: number;
}) {
  return (
    <D.Root open={abierto} onOpenChange={(v) => !v && onCerrar()}>
      <AnimatePresence>
        {abierto && (
          <D.Portal forceMount>
            <D.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-50 bg-[#07040e]/60"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
              />
            </D.Overlay>
            <D.Content asChild forceMount>
              <motion.div
                className="flotante fixed left-1/2 top-1/2 z-50 w-[calc(100vw-32px)] max-h-[calc(100dvh-48px)] overflow-y-auto scroll-fino rounded-[22px] p-6"
                style={{ maxWidth: ancho, x: "-50%", y: "-50%" }}
                initial={{ opacity: 0, scale: 0.96, y: "-46%" }}
                animate={{ opacity: 1, scale: 1, y: "-50%", transition: resortePanel }}
                exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.16 } }}
              >
                <div className="flex items-start justify-between gap-4 mb-5">
                  <div>
                    <D.Title className="text-[20px] font-semibold tracking-[-0.03em]">{titulo}</D.Title>
                    {descripcion ? <D.Description className="text-[13px] text-texto-2 mt-1">{descripcion}</D.Description> : <D.Description className="sr-only">{titulo}</D.Description>}
                  </div>
                  <D.Close className="boton boton-fantasma !min-h-10 !px-2.5 -mr-2 -mt-1" aria-label="Cerrar">
                    <X size={18} />
                  </D.Close>
                </div>
                {children}
              </motion.div>
            </D.Content>
          </D.Portal>
        )}
      </AnimatePresence>
    </D.Root>
  );
}

export function Campo({ etiqueta, children, ayuda }: { etiqueta: string; children: ReactNode; ayuda?: string }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="etiqueta">{etiqueta}</span>
      {children}
      {ayuda ? <span className="text-[12px] text-texto-3">{ayuda}</span> : null}
    </label>
  );
}
