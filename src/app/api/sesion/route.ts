import { cookies } from "next/headers";
import { z } from "zod";
import { consulta } from "@/servidor/db";
import { responder, usuarioActual } from "@/servidor/api";
import { ErrorValidacion } from "@/servidor/repositorio";
import { COOKIE_SESION, DURACION_SESION_S, firmarSesion, verificarClave } from "@/lib/firma";

const entrada = z.object({ email: z.email("Escribí un email válido"), clave: z.string().min(1, "Escribí tu contraseña") });

/** Ingresar. Límite simple de intentos por proceso para frenar fuerza bruta. */
const intentos = new Map<string, { n: number; hasta: number }>();

export async function POST(req: Request) {
  return responder(async () => {
    const { email, clave } = entrada.parse(await req.json());
    const k = email.toLowerCase();
    const i = intentos.get(k);
    if (i && i.n >= 5 && i.hasta > Date.now()) throw new ErrorValidacion("Demasiados intentos. Esperá un minuto y volvé a probar.");
    const r = await consulta("select id, nombre, clave_hash, activo from equipo where lower(email) = $1", [k]);
    const u = r.rows[0];
    if (!u || !u.activo || !verificarClave(clave, u.clave_hash)) {
      intentos.set(k, { n: (i?.n ?? 0) + 1, hasta: Date.now() + 60_000 });
      throw new ErrorValidacion("El email o la contraseña no coinciden.");
    }
    intentos.delete(k);
    const c = await cookies();
    c.set(COOKIE_SESION, firmarSesion(u.id), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: DURACION_SESION_S,
    });
    return { id: u.id as string, nombre: u.nombre as string };
  });
}

export async function GET() {
  return responder(async () => ({ usuarioId: await usuarioActual() }));
}

export async function DELETE() {
  return responder(async () => {
    (await cookies()).delete(COOKIE_SESION);
    return { salio: true };
  });
}
