"use client";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import { useCRM } from "@/cliente/store";
import { iniciarSincronizacion } from "@/cliente/sincronizacion";
import { Aurora } from "./Aurora";
import { LuzCursor } from "./LuzCursor";
import { BarraEstado } from "./BarraEstado";
import { Dock } from "./Dock";
import { Paleta } from "./Paleta";
import { PanelRegistro } from "./PanelRegistro";
import { DialogosGlobales } from "./Dialogos";
import { Avisos } from "./Avisos";
import { EspacioAgente } from "./EspacioAgente";

/**
 * El escritorio del sistema: aurora de fondo, una única ventana principal con el módulo activo,
 * dock, paleta, panel de registro y avisos.
 *
 * Arranque: un punto turquesa pulsa mientras se hidrata el store; al terminar se expande y se
 * convierte en la ventana (layoutId compartido), la aurora empieza a moverse y el contenido
 * entra en cascada. Todo por debajo de 1.8 s.
 */
export function Escritorio({ children }: { children: ReactNode }) {
  const listo = useCRM((s) => s.listo);
  const reducido = useReducedMotion();
  const [minimo, setMinimo] = useState(false);

  useEffect(() => {
    void iniciarSincronizacion();
    const t = setTimeout(() => setMinimo(true), 450);
    return () => clearTimeout(t);
  }, []);

  const abierto = listo && minimo;

  return (
    <LayoutGroup>
      <Aurora activa={abierto} />
      <LuzCursor />
      <AnimatePresence>
        {!abierto && (
          <motion.div key="punto" className="fixed inset-0 z-10 grid place-items-center" exit={{ opacity: 1 }}>
            <motion.div
              layoutId="ventana-os"
              className="size-3.5 rounded-full bg-turquesa"
              style={{ borderRadius: 999, boxShadow: "0 0 30px 6px rgba(45,226,200,.45)" }}
              animate={reducido ? undefined : { scale: [1, 1.35, 1], opacity: [1, 0.7, 1] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
            />
            <span className="sr-only" role="status">
              Cargando el sistema
            </span>
          </motion.div>
        )}
      </AnimatePresence>
      {abierto && (
        <motion.div
          layoutId="ventana-os"
          transition={{ type: "spring", stiffness: 140, damping: 24, mass: 1 }}
          style={{ borderRadius: 26 }}
          className="ventana fixed z-10 inset-x-0 top-0 bottom-[64px] md:inset-x-8 md:top-6 md:bottom-[104px] xl:inset-x-[max(32px,calc((100vw-1440px)/2))] flex flex-col overflow-hidden"
        >
          <motion.div
            aria-hidden
            className="absolute inset-0 bg-turquesa pointer-events-none z-30"
            initial={{ opacity: 0.9 }}
            animate={{ opacity: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } }}
          />
          <motion.div className="flex flex-col h-full min-h-0" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.25, duration: 0.4 } }}>
            <BarraEstado />
            <main id="contenido" className="relative flex-1 min-h-0 overflow-y-auto overflow-x-hidden scroll-fino">
              {children}
            </main>
          </motion.div>
        </motion.div>
      )}
      {abierto && (
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.45, type: "spring", stiffness: 260, damping: 30 } }} className="relative z-30">
          <Dock />
        </motion.div>
      )}
      <Paleta />
      <PanelRegistro />
      <DialogosGlobales />
      <Avisos />
      <div className="fixed right-6 bottom-[112px] z-30">
        <EspacioAgente />
      </div>
    </LayoutGroup>
  );
}
