import "server-only";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { COOKIE_SESION, leerSesion } from "@/lib/firma";
import { ErrorConfig } from "./db";
import { ErrorValidacion } from "./repositorio";

export async function usuarioActual(): Promise<string | null> {
  const c = await cookies();
  return leerSesion(c.get(COOKIE_SESION)?.value)?.uid ?? null;
}

const MENSAJES_PG: Record<string, string> = {
  "23503": "Ese registro está vinculado a otro que no existe, o no se puede borrar porque otros dependen de él.",
  "23505": "Ya existe un registro con ese valor único (por ejemplo, el mismo email).",
  "23514": "Algún valor está fuera del rango permitido.",
  "22P02": "Algún valor tiene un formato inválido.",
};

/** Envuelve un handler: convierte errores conocidos en respuestas claras y nunca filtra secretos. */
export async function responder<T>(fn: () => Promise<T>, estado = 200) {
  try {
    const datos = await fn();
    return NextResponse.json({ ok: true, datos }, { status: estado });
  } catch (e) {
    if (e instanceof ErrorValidacion) return NextResponse.json({ ok: false, error: e.message, campo: e.campo }, { status: 400 });
    if (e instanceof ZodError) {
      const i = e.issues[0];
      return NextResponse.json({ ok: false, error: i?.message ?? "Datos inválidos", campo: i?.path.join(".") }, { status: 400 });
    }
    if (e instanceof ErrorConfig) return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
    const codigo = (e as { code?: string }).code;
    if (codigo && MENSAJES_PG[codigo]) return NextResponse.json({ ok: false, error: MENSAJES_PG[codigo] }, { status: 400 });
    console.error("[api]", (e as Error).message);
    return NextResponse.json(
      { ok: false, error: "No se pudo completar la operación. Revisá la conexión con la base y volvé a intentar." },
      { status: 500 },
    );
  }
}
