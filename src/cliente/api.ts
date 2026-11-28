"use client";
import { toast } from "sonner";
import { esquema, type Tabla } from "@/config";
import type { RegistroBase } from "@/tipos";
import { useCRM } from "./store";

/**
 * Escrituras desde la interfaz. Todas son optimistas: la pantalla cambia al instante, el servidor
 * valida y escribe, y si algo falla se revierte con un aviso que explica qué pasó y ofrece reintentar.
 */

/** ids escritos desde esta pestaña hace instantes: su eco por SSE no dispara onda ni aviso. */
export const escriturasPropias = new Map<string, number>();
const marcarPropia = (id: string) => escriturasPropias.set(id, Date.now());

type Respuesta<T> = { ok: true; datos: T } | { ok: false; error: string; campo?: string };

export async function pedir<T>(url: string, init?: RequestInit): Promise<T> {
  let r: Response;
  try {
    r = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  } catch {
    throw new Error("No hay conexión con el servidor. Revisá tu internet.");
  }
  if (r.status === 401) {
    window.location.href = "/ingresar";
    throw new Error("Tu sesión venció.");
  }
  const j = (await r.json().catch(() => ({ ok: false, error: "Respuesta inválida del servidor." }))) as Respuesta<T>;
  if (!j.ok) throw new Error(j.error);
  return j.datos;
}

function soloLectura() {
  if (useCRM.getState().conexion === "sinConexion") {
    toast.error("Sin conexión", { description: "El sistema está en solo lectura hasta que vuelva la conexión." });
    return true;
  }
  return false;
}

export async function guardar(tabla: Tabla, id: string, cambios: Record<string, unknown>): Promise<boolean> {
  if (soloLectura()) return false;
  const st = useCRM.getState();
  const previo = (st.registros[tabla] as RegistroBase[]).find((r) => r.id === id);
  if (!previo) return false;
  st.upsert(tabla, { ...previo, ...(cambios as Partial<RegistroBase>) } as RegistroBase);
  marcarPropia(id);
  try {
    const r = await pedir<RegistroBase>(`/api/registros/${tabla}/${id}`, { method: "PATCH", body: JSON.stringify(cambios) });
    useCRM.getState().upsert(tabla, r);
    return true;
  } catch (e) {
    useCRM.getState().upsert(tabla, previo);
    toast.error("No se guardó el cambio", {
      description: (e as Error).message,
      action: { label: "Reintentar", onClick: () => void guardar(tabla, id, cambios) },
    });
    return false;
  }
}

export async function crear(tabla: Tabla, datos: Record<string, unknown>): Promise<RegistroBase | null> {
  if (soloLectura()) return null;
  const tmp = `tmp-${crypto.randomUUID()}`;
  const ahora = new Date().toISOString();
  useCRM.getState().upsert(tabla, { id: tmp, creado: ahora, actualizado: ahora, ...datos } as RegistroBase);
  try {
    const r = await pedir<RegistroBase>(`/api/registros/${tabla}`, { method: "POST", body: JSON.stringify(datos) });
    marcarPropia(r.id);
    useCRM.getState().quitar(tabla, tmp);
    useCRM.getState().upsert(tabla, r);
    toast.success(`${esquema[tabla].singular} ${esquema[tabla].genero === "f" ? "creada" : "creado"}`);
    return r;
  } catch (e) {
    useCRM.getState().quitar(tabla, tmp);
    toast.error("No se pudo crear", {
      description: (e as Error).message,
      action: { label: "Reintentar", onClick: () => void crear(tabla, datos) },
    });
    return null;
  }
}

export async function eliminar(tabla: Tabla, id: string): Promise<boolean> {
  if (soloLectura()) return false;
  const previo = (useCRM.getState().registros[tabla] as RegistroBase[]).find((r) => r.id === id);
  useCRM.getState().quitar(tabla, id);
  marcarPropia(id);
  try {
    await pedir(`/api/registros/${tabla}/${id}`, { method: "DELETE" });
    toast.success("Eliminado");
    return true;
  } catch (e) {
    if (previo) useCRM.getState().upsert(tabla, previo);
    toast.error("No se pudo eliminar", { description: (e as Error).message });
    return false;
  }
}

/** Ejecuta una acción de negocio y aplica al store todos los registros que devuelve. */
export async function accion<T = unknown>(nombre: string, datos: Record<string, unknown>, mensaje?: string): Promise<T | null> {
  if (soloLectura()) return null;
  try {
    const r = await pedir<T>(`/api/acciones/${nombre}`, { method: "POST", body: JSON.stringify(datos) });
    aplicarResultado(r);
    if (mensaje) toast.success(mensaje);
    return r;
  } catch (e) {
    toast.error("No se pudo completar", {
      description: (e as Error).message,
      action: { label: "Reintentar", onClick: () => void accion(nombre, datos, mensaje) },
    });
    return null;
  }
}

/** Reconoce registros en la respuesta de una acción por su forma y los guarda en su tabla. */
function aplicarResultado(r: unknown) {
  const st = useCRM.getState();
  const tablaDe: Record<string, Tabla> = {
    cliente: "clientes",
    venta: "ventas",
    pago: "pagos",
    lead: "leads",
    cita: "citas",
    pagos: "pagos",
  };
  const visitar = (clave: string | null, v: unknown) => {
    if (!v || typeof v !== "object") return;
    if (Array.isArray(v)) return v.forEach((x) => visitar(clave, x));
    const o = v as RegistroBase;
    if (clave && tablaDe[clave] && typeof o.id === "string") {
      marcarPropia(o.id);
      st.upsert(tablaDe[clave], o);
      return;
    }
    if (clave === null && "inicio" in o && "titulo" in o && typeof o.id === "string") {
      marcarPropia(o.id);
      st.upsert("citas", o);
      return;
    }
    for (const [k, x] of Object.entries(o)) visitar(k, x);
  };
  visitar(null, r);
}
