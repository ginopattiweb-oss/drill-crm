/**
 * Sesiones firmadas con HMAC. Sin dependencias: usa node:crypto.
 * La cookie guarda { uid, exp } en base64url más su firma. No hay datos sensibles adentro.
 */
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export const COOKIE_SESION = "crm_sesion";
export const DURACION_SESION_S = 60 * 60 * 24 * 14;

function secreto(): string {
  const s = process.env.SESION_SECRETO;
  if (!s || s.length < 32) throw new Error("Falta SESION_SECRETO (mínimo 32 caracteres) en .env.local.");
  return s;
}

const b64 = (b: Buffer | string) => Buffer.from(b).toString("base64url");

export function firmarSesion(uid: string): string {
  const cuerpo = b64(JSON.stringify({ uid, exp: Math.floor(Date.now() / 1000) + DURACION_SESION_S }));
  const firma = createHmac("sha256", secreto()).update(cuerpo).digest("base64url");
  return [cuerpo, firma].join(".");
}

export function leerSesion(token: string | undefined | null): { uid: string } | null {
  if (!token) return null;
  const [cuerpo, firma] = token.split(".");
  if (!cuerpo || !firma) return null;
  let esperada: string;
  try {
    esperada = createHmac("sha256", secreto()).update(cuerpo).digest("base64url");
  } catch {
    return null;
  }
  const a = Buffer.from(firma);
  const b = Buffer.from(esperada);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const datos = JSON.parse(Buffer.from(cuerpo, "base64url").toString()) as { uid: string; exp: number };
    if (datos.exp < Date.now() / 1000) return null;
    return { uid: datos.uid };
  } catch {
    return null;
  }
}

const SEP = "$";

export function hashClave(clave: string): string {
  const sal = randomBytes(16);
  const h = scryptSync(clave, sal, 64);
  return ["scrypt", sal.toString("base64url"), h.toString("base64url")].join(SEP);
}

export function verificarClave(clave: string, guardado: string | null): boolean {
  if (!guardado) return false;
  const [alg, sal, h] = guardado.split(SEP);
  if (alg !== "scrypt" || !sal || !h) return false;
  const calc = scryptSync(clave, Buffer.from(sal, "base64url"), 64);
  const esperado = Buffer.from(h, "base64url");
  return calc.length === esperado.length && timingSafeEqual(calc, esperado);
}
