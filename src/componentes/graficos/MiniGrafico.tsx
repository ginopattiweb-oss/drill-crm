"use client";
import { motion } from "motion/react";
import { useId, useMemo } from "react";
import { scaleLinear } from "d3-scale";
import { area, curveMonotoneX, line } from "d3-shape";
import { curva } from "../ui/movimiento";

/** Minigráfico de línea que se dibuja con animación de trazo. */
export function MiniGrafico({ datos, ancho = 160, alto = 44, retardo = 0, color = "var(--lila)", className }: {
  datos: number[];
  ancho?: number;
  alto?: number;
  retardo?: number;
  color?: string;
  className?: string;
}) {
  const id = useId().replace(/:/g, "");
  const { d, a, ultimo } = useMemo(() => {
    const x = scaleLinear().domain([0, Math.max(1, datos.length - 1)]).range([2, ancho - 4]);
    const max = Math.max(1, ...datos);
    const y = scaleLinear().domain([0, max]).range([alto - 3, 4]);
    const l = line<number>().x((_, i) => x(i)).y((v) => y(v)).curve(curveMonotoneX);
    const ar = area<number>().x((_, i) => x(i)).y0(alto).y1((v) => y(v)).curve(curveMonotoneX);
    return { d: l(datos) ?? "", a: ar(datos) ?? "", ultimo: { x: x(datos.length - 1), y: y(datos[datos.length - 1] ?? 0) } };
  }, [datos, ancho, alto]);
  return (
    <svg viewBox={`0 0 ${ancho} ${alto}`} width="100%" height={alto} preserveAspectRatio="none" className={className} aria-hidden>
      <defs>
        <linearGradient id={`a-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.28" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <motion.path d={a} fill={`url(#a-${id})`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: retardo + 0.4, duration: 0.6 }} />
      <motion.path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={1.75}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ delay: retardo, duration: 1.1, ease: curva }}
      />
      <motion.circle cx={ultimo.x} cy={ultimo.y} r={2.6} fill={color} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: retardo + 1, type: "spring", stiffness: 400, damping: 20 }} />
    </svg>
  );
}
