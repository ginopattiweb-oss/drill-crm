"use client";
import { useEffect, useRef } from "react";
import { useCRM } from "@/cliente/store";

/** Halo violeta que sigue al puntero con interpolación. Solo escritorio con puntero fino. */
export function LuzCursor() {
  const ref = useRef<HTMLDivElement>(null);
  const activa = useCRM((s) => s.prefs.luzCursor);

  useEffect(() => {
    if (!activa) return;
    const fino = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const el = ref.current;
    if (!fino || reducido || !el) return;
    let x = window.innerWidth / 2,
      y = window.innerHeight / 2,
      ox = x,
      oy = y,
      raf = 0,
      visto = false;
    const mover = (e: PointerEvent) => {
      ox = e.clientX;
      oy = e.clientY;
      if (!visto) {
        visto = true;
        x = ox;
        y = oy;
        el.style.opacity = "1";
      }
    };
    const bucle = () => {
      x += (ox - x) * 0.09;
      y += (oy - y) * 0.09;
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      raf = requestAnimationFrame(bucle);
    };
    window.addEventListener("pointermove", mover, { passive: true });
    raf = requestAnimationFrame(bucle);
    return () => {
      window.removeEventListener("pointermove", mover);
      cancelAnimationFrame(raf);
    };
  }, [activa]);

  if (!activa) return null;
  return <div ref={ref} className="luz-cursor" aria-hidden />;
}
