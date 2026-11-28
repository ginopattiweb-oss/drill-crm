"use client";
import { motion } from "motion/react";
import { curva } from "../ui/movimiento";

/** Anillo de progreso animado. */
export function Anillo({ valor, tamano = 56, grosor = 5, retardo = 0 }: { valor: number; tamano?: number; grosor?: number; retardo?: number }) {
  const r = (tamano - grosor) / 2;
  const v = Math.max(0, Math.min(100, valor));
  return (
    <div className="relative shrink-0" style={{ width: tamano, height: tamano }} role="img" aria-label={`${Math.round(v)}% de avance`}>
      <svg width={tamano} height={tamano} className="-rotate-90">
        <defs>
          <linearGradient id="anillo-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#c9a8ff" />
            <stop offset="1" stopColor="#f239ff" />
          </linearGradient>
        </defs>
        <circle cx={tamano / 2} cy={tamano / 2} r={r} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth={grosor} />
        <motion.circle
          cx={tamano / 2}
          cy={tamano / 2}
          r={r}
          fill="none"
          stroke="url(#anillo-g)"
          strokeWidth={grosor}
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: v / 100 }}
          transition={{ delay: retardo, duration: 1.1, ease: curva }}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-[12.5px] font-semibold num text-numero">{Math.round(v)}%</span>
    </div>
  );
}
