import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_SESION, leerSesion } from "./lib/firma";

/**
 * Protege todo el CRM detrás del login. Quedan libres la pantalla de ingreso, el endpoint de
 * sesión y los webhooks entrantes (reservados para el agente de WhatsApp).
 */
const LIBRES = [/^\/ingresar$/, /^\/api\/sesion$/, /^\/api\/webhooks\//];

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (LIBRES.some((r) => r.test(pathname))) return NextResponse.next();
  const sesion = leerSesion(req.cookies.get(COOKIE_SESION)?.value);
  if (sesion) return NextResponse.next();
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ ok: false, error: "Tu sesión venció. Volvé a ingresar." }, { status: 401 });
  }
  const url = req.nextUrl.clone();
  url.pathname = "/ingresar";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|.*\\.(?:png|jpg|svg|webp|woff2)$).*)"],
};
