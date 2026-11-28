import { config } from "@/config";

/** Dinero con el formato "US$ 1.500": símbolo, espacio y separador de miles del locale. */
export function dinero(n: number | null | undefined, decimales = 0): string {
  const v = Number(n ?? 0);
  const num = new Intl.NumberFormat(config.region.locale, {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  }).format(v);
  return `${config.region.moneda.simbolo} ${num}`;
}

export function numero(n: number, decimales = 0) {
  return new Intl.NumberFormat(config.region.locale, { maximumFractionDigits: decimales }).format(n);
}

export function porcentaje(n: number) {
  return `${Math.round(n)}%`;
}

/** "Nuevo lead" / "Nueva visita" según el género de la entidad. */
export function nuevo(genero: "m" | "f", singular: string) {
  return `${genero === "f" ? "Nueva" : "Nuevo"} ${singular.toLowerCase()}`;
}

export function iniciales(nombre: string) {
  return nombre
    .replace(/^(Dra?\.|Lic\.)\s*/, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function plural(n: number, singular: string, pluralTxt: string) {
  return `${numero(n)} ${n === 1 ? singular.toLowerCase() : pluralTxt.toLowerCase()}`;
}

/** Primera letra en mayúscula, el resto como viene ("sábado, 28 de noviembre"). */
export function capitalizar(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
