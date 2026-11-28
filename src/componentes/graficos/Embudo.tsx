"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useMemo, useState } from "react";
import { numero } from "@/lib/formato";
import { curva } from "../ui/movimiento";

interface Tramo {
  id: string;
  nombre: string;
  valor: number;
  conversion: number | null;
}

/**
 * Embudo vivo: flujo de leads a cobrado. El ancho de cada tramo es proporcional a su volumen,
 * con degradado de violeta a magenta y partículas de luz lila que viajan despacio.
 * Al pasar el puntero (o el foco) por un tramo, se ilumina y muestra su número y conversión.
 */
export function Embudo({ tramos }: { tramos: Tramo[] }) {
  const reducido = useReducedMotion();
  const [activo, setActivo] = useState<number | null>(null);
  const W = 1000;
  const H = 190;
  const n = tramos.length;
  const paso = W / n;
  const max = Math.max(1, tramos[0]?.valor ?? 1);
  const altura = (v: number) => Math.max(14, (v / max) * (H - 24));

  const formas = useMemo(
    () =>
      tramos.map((t, i) => {
        const x0 = i * paso;
        const x1 = x0 + paso;
        const h0 = altura(t.valor);
        const h1 = altura(tramos[i + 1]?.valor ?? t.valor * 0.85);
        const c = H / 2;
        const cx = x0 + paso * 0.62;
        const d = `M ${x0} ${c - h0 / 2} C ${cx} ${c - h0 / 2}, ${cx} ${c - h1 / 2}, ${x1} ${c - h1 / 2} L ${x1} ${c + h1 / 2} C ${cx} ${c + h1 / 2}, ${cx} ${c + h0 / 2}, ${x0} ${c + h0 / 2} Z`;
        // Recorridos para partículas: líneas internas a distintas alturas relativas.
        const rutas = [-0.3, 0, 0.28].map((k) => `M ${x0} ${c + (k * h0) / 2} C ${cx} ${c + (k * h0) / 2}, ${cx} ${c + (k * h1) / 2}, ${x1} ${c + (k * h1) / 2}`);
        return { d, rutas, x0, h0 };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tramos.map((t) => t.valor).join(",")],
  );

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto overflow-visible" role="img" aria-label={tramos.map((t) => `${t.nombre}: ${t.valor}`).join(", ")}>
        <defs>
          <linearGradient id="embudo-g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={W} y2="0">
            <stop offset="0" stopColor="#8943e3" stopOpacity="0.85" />
            <stop offset="0.55" stopColor="#9b2bff" stopOpacity="0.8" />
            <stop offset="1" stopColor="#f239ff" stopOpacity="0.85" />
          </linearGradient>
          <filter id="embudo-brillo" x="-20%" y="-50%" width="140%" height="200%">
            <feGaussianBlur stdDeviation="14" />
          </filter>
        </defs>
        <g filter="url(#embudo-brillo)" opacity={0.55}>
          {formas.map((f, i) => (
            <path key={i} d={f.d} fill="url(#embudo-g)" />
          ))}
        </g>
        {formas.map((f, i) => (
          <motion.path
            key={tramos[i].id}
            d={f.d}
            fill="url(#embudo-g)"
            initial={{ opacity: 0, scaleX: 0.6 }}
            animate={{ opacity: activo === null || activo === i ? 1 : 0.4, scaleX: 1 }}
            transition={{ opacity: { duration: 0.3 }, scaleX: { delay: 0.2 + i * 0.12, duration: 0.8, ease: curva } }}
            style={{ transformOrigin: `${f.x0}px ${H / 2}px` }}
            onPointerEnter={() => setActivo(i)}
            onPointerLeave={() => setActivo(null)}
            onFocus={() => setActivo(i)}
            onBlur={() => setActivo(null)}
            tabIndex={0}
            aria-label={`${tramos[i].nombre}: ${tramos[i].valor}`}
            className="cursor-pointer outline-none"
          />
        ))}
        {formas.map((f, i) => (
          <rect key={`sep-${i}`} x={f.x0} y={8} width={1} height={H - 16} fill="rgba(255,255,255,.12)" />
        ))}
        {!reducido &&
          formas.flatMap((f, i) =>
            f.rutas.map((ruta, k) =>
              Array.from({ length: 2 }, (_, j) => (
                <circle
                  key={`${i}-${k}-${j}`}
                  r={k === 1 ? 2.4 : 1.6}
                  fill="#c9a8ff"
                  className="particula"
                  style={
                    {
                      offsetPath: `path("${ruta}")`,
                      "--dur": `${6.5 + k * 1.3 + i * 0.4}s`,
                      "--retraso": `${-(j * 3.4 + k * 1.7 + i * 0.9)}s`,
                      filter: "drop-shadow(0 0 4px rgba(201,168,255,.9))",
                    } as React.CSSProperties
                  }
                />
              )),
            ),
          )}
      </svg>
      <div className="grid mt-4" style={{ gridTemplateColumns: `repeat(${n}, minmax(0,1fr))` }}>
        {tramos.map((t, i) => (
          <div key={t.id} className="px-1 sm:px-3 first:pl-0">
            <p className="etiqueta truncate">{t.nombre}</p>
            <p className={`num text-[20px] sm:text-[24px] font-semibold tracking-[-0.03em] transition-colors ${activo === i ? "text-white" : "text-numero/90"}`}>{numero(t.valor)}</p>
            <AnimatePresence mode="wait">
              <motion.p key={`${activo === i}`} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} className="text-[12px] text-texto-3 num">
                {t.conversion === null ? "punto de partida" : `${Math.round(t.conversion)}% del tramo anterior`}
              </motion.p>
            </AnimatePresence>
          </div>
        ))}
      </div>
    </div>
  );
}
