"use client";
import { motion, useReducedMotion } from "motion/react";
import { useRef, type ComponentProps, type PointerEvent as RPointerEvent } from "react";
import clsx from "clsx";
import { useCRM } from "@/cliente/store";

type Props = Omit<ComponentProps<typeof motion.div>, "ref"> & {
  estado?: "normal" | "atencion" | "alerta";
  /** Inclinación 3D (solo tarjetas grandes de Inicio). */
  inclinable?: boolean;
  interactiva?: boolean;
  /** id del registro: si cambió en vivo, la onda turquesa lo recorre una vez. */
  registroId?: string;
};

/** Tarjeta de vidrio con foco que sigue al puntero, estados y onda en vivo. */
export function Tarjeta({ estado = "normal", inclinable, interactiva, registroId, className, children, onPointerMove, onPointerLeave, style, ...resto }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const reducido = useReducedMotion();
  const inclinar = useCRM((s) => s.prefs.inclinacion) && inclinable && !reducido;
  const pulso = useCRM((s) => (registroId ? s.pulsos[registroId] : undefined));
  const barrido = useCRM((s) => (registroId ? s.barrido === registroId : false));

  const mover = (e: RPointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (el) {
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      el.style.setProperty("--mx", `${x}px`);
      el.style.setProperty("--my", `${y}px`);
      if (inclinar && e.pointerType === "mouse" && window.innerWidth >= 1024) {
        const rx = ((y / r.height) - 0.5) * -8;
        const ry = ((x / r.width) - 0.5) * 8;
        el.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-4px)`;
      }
    }
    onPointerMove?.(e);
  };
  const salir = (e: RPointerEvent<HTMLDivElement>) => {
    if (inclinar && ref.current) ref.current.style.transform = "";
    onPointerLeave?.(e);
  };

  return (
    <motion.div
      ref={ref}
      className={clsx("vidrio", estado !== "normal" && estado, (interactiva || inclinable) && "interactiva", barrido && "barrido-lila", className)}
      onPointerMove={mover}
      onPointerLeave={salir}
      style={style}
      {...resto}
    >
      <span className="foco" aria-hidden />
      {pulso ? <span key={pulso} className="onda-viva" aria-hidden /> : null}
      <div className="relative z-[1] h-full">{children as React.ReactNode}</div>
    </motion.div>
  );
}
