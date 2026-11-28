"use client";
import NumberFlow from "@number-flow/react";
import { useEffect, useState } from "react";
import { config } from "@/config";

/**
 * Número que rueda hasta su valor al aparecer (0.95 s, con retardo) y, cuando cambia en vivo,
 * rueda solo los dígitos que cambian.
 */
export function Numero({ valor, moneda, sufijo, retardo = 0, decimales = 0, className }: {
  valor: number;
  moneda?: boolean;
  sufijo?: string;
  retardo?: number;
  decimales?: number;
  className?: string;
}) {
  const [mostrado, setMostrado] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setMostrado(valor), retardo * 1000);
    return () => clearTimeout(t);
  }, [valor, retardo]);
  return (
    <NumberFlow
      className={className}
      value={mostrado}
      locales={config.region.locale}
      prefix={moneda ? `${config.region.moneda.simbolo} ` : undefined}
      suffix={sufijo}
      format={{ maximumFractionDigits: decimales, minimumFractionDigits: 0 }}
      transformTiming={{ duration: 950, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }}
      spinTiming={{ duration: 950, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }}
      opacityTiming={{ duration: 400, easing: "ease-out" }}
      willChange
    />
  );
}
