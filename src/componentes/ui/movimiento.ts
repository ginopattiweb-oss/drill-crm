/** Constantes de movimiento compartidas. Una sola curva y resortes amortiguados. */
export const curva = [0.22, 1, 0.36, 1] as const;
export const resortePanel = { type: "spring", stiffness: 260, damping: 30 } as const;
export const resorteDetalle = { type: "spring", stiffness: 260, damping: 30, mass: 0.9 } as const;
export const resorteIndicador = { type: "spring", stiffness: 380, damping: 32 } as const;
export const resorteBadge = { type: "spring", stiffness: 420, damping: 22 } as const;

/** Entrada en cascada: 0.5 s, 60 ms entre elementos. Salida al 60 % de la duración. */
export const cascada = {
  oculto: { opacity: 0, y: 14 },
  visible: (i = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.5, ease: curva, delay: i * 0.06 } }),
  salida: { opacity: 0, y: -6, transition: { duration: 0.3, ease: curva } },
};
