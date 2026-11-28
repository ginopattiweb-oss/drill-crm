/** Utilidades de fecha que funcionan igual en servidor y navegador, siempre en la zona del negocio. */
import { config } from "@/config";

const TZ = () => config.region.zonaHoraria;

/** Fecha de hoy en la zona horaria del negocio, como "AAAA-MM-DD". */
export function hoyISO(ahora: Date = new Date()): string {
  return fechaLocal(ahora);
}

export function fechaLocal(d: Date): string {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: TZ(), year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  return p; // en-CA ya da AAAA-MM-DD
}

export function sumarDias(fecha: string, dias: number): string {
  const [a, m, d] = fecha.split("-").map(Number);
  const x = new Date(Date.UTC(a, m - 1, d + dias));
  return x.toISOString().slice(0, 10);
}

export function diasEntre(desde: string, hasta: string): number {
  const a = Date.parse(desde + "T00:00:00Z");
  const b = Date.parse(hasta + "T00:00:00Z");
  return Math.round((b - a) / 86_400_000);
}

/** "AAAA-MM" del mes de una fecha local. */
export const mesDe = (fecha: string) => fecha.slice(0, 7);

export function sumarMeses(mes: string, n: number): string {
  const [a, m] = mes.split("-").map(Number);
  const x = new Date(Date.UTC(a, m - 1 + n, 1));
  return x.toISOString().slice(0, 7);
}

/** Hora local (0 a 24 con decimales) de un instante, en la zona del negocio. */
export function horaLocal(iso: string): number {
  const partes = new Intl.DateTimeFormat("en-GB", { timeZone: TZ(), hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .formatToParts(new Date(iso));
  const h = Number(partes.find((p) => p.type === "hour")?.value ?? 0);
  const m = Number(partes.find((p) => p.type === "minute")?.value ?? 0);
  return h + m / 60;
}

/** Convierte fecha local + hora local del negocio a un instante ISO con offset correcto. */
export function instanteDesdeLocal(fecha: string, hora: string): string {
  const [a, mo, d] = fecha.split("-").map(Number);
  const [h, mi] = hora.split(":").map(Number);
  const guess = Date.UTC(a, mo - 1, d, h, mi);
  // offset de la zona en ese momento
  const enZona = new Date(new Date(guess).toLocaleString("en-US", { timeZone: TZ() }));
  const enUTC = new Date(new Date(guess).toLocaleString("en-US", { timeZone: "UTC" }));
  const offset = enZona.getTime() - enUTC.getTime();
  return new Date(guess - offset).toISOString();
}

export function formatearFecha(fecha: string, opciones: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) {
  const d = fecha.length === 10 ? new Date(fecha + "T12:00:00Z") : new Date(fecha);
  return new Intl.DateTimeFormat(config.region.locale, { timeZone: fecha.length === 10 ? "UTC" : TZ(), ...opciones }).format(d);
}

export function formatearHora(iso: string) {
  return new Intl.DateTimeFormat(config.region.locale, { timeZone: TZ(), hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(
    new Date(iso),
  );
}

/** Lunes de la semana de una fecha local. */
export function lunesDe(fecha: string): string {
  const d = new Date(fecha + "T12:00:00Z").getUTCDay();
  return sumarDias(fecha, d === 0 ? -6 : 1 - d);
}
