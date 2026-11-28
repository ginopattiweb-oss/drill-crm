"use client";
import { toast } from "sonner";
import { esquema, type Tabla } from "@/config";
import type { EntradaActividad, EventoCambio, RegistroBase, RegistrosPorTabla } from "@/tipos";
import { escriturasPropias, pedir } from "./api";
import { useCRM } from "./store";

/**
 * Sincronización del navegador:
 * 1. Una sola solicitud a /api/datos al arrancar.
 * 2. Server-Sent Events desde /api/eventos con cada cambio (reconexión con espera creciente).
 * 3. Si el tiempo real no se puede sostener, modo manual: resincroniza al volver a la pestaña
 *    (como mucho una vez por minuto) y con el botón Sincronizar.
 */

let fuente: EventSource | null = null;
let intentos = 0;
let ultimaResync = 0;
let temporizador: ReturnType<typeof setTimeout> | null = null;

export async function cargarTodo(): Promise<void> {
  const d = await pedir<{ registros: RegistrosPorTabla; actividad: EntradaActividad[]; usuarioId: string | null }>("/api/datos");
  useCRM.getState().hidratar(d);
}

export async function sincronizar(): Promise<void> {
  const st = useCRM.getState();
  const previo = st.conexion;
  st.setConexion("sincronizando");
  try {
    await cargarTodo();
    ultimaResync = Date.now();
    useCRM.getState().setConexion(fuente && fuente.readyState === EventSource.OPEN ? "vivo" : previo === "sinConexion" ? "manual" : previo === "arrancando" ? "manual" : previo);
  } catch {
    useCRM.getState().setConexion("sinConexion");
  }
}

function nombreDe(tabla: Tabla, r: RegistroBase | undefined) {
  if (!r) return esquema[tabla].singular;
  return String(r[esquema[tabla].campoPrincipal] ?? esquema[tabla].singular);
}

function describir(e: EventoCambio): string {
  const def = esquema[e.tabla];
  if (e.op === "eliminar") return `Se eliminó ${def.genero === "f" ? "una" : "un"} ${def.singular.toLowerCase()}`;
  const nombre = nombreDe(e.tabla, e.registro);
  if (e.op === "crear") return `${def.genero === "f" ? "Nueva" : "Nuevo"} ${def.singular.toLowerCase()}: ${nombre}`;
  const campos = (e.actividad?.campos ?? [])
    .map((col) => def.campos.find((c) => c.columna === col)?.etiqueta ?? (col === "extra" ? "datos extra" : null))
    .filter(Boolean);
  return `${nombre}: cambió ${campos.length ? campos.join(", ").toLowerCase() : "un dato"}`;
}

function alCambio(e: EventoCambio) {
  const st = useCRM.getState();
  const id = e.op === "eliminar" ? e.id : e.registro.id;
  if (e.op === "eliminar") st.quitar(e.tabla, e.id);
  else st.upsert(e.tabla, e.registro);
  if (e.actividad) st.agregarActividad(e.actividad);
  st.marcarSincronizado();

  const propia = Date.now() - (escriturasPropias.get(id) ?? 0) < 4000;
  if (propia) return;
  // Cambio de otra pestaña, de otra persona o hecho directo en la base: pulso en vivo.
  st.latir();
  if (e.op !== "eliminar") st.pulsar(id);
  const origen = e.actividad?.origen;
  toast(describir(e), {
    description: origen === "externo" ? "Cambio hecho directamente en la base" : origen === "agente" ? "Cambio hecho por el agente" : "Cambio hecho por otra persona del equipo",
  });
}

function conectar() {
  if (typeof EventSource === "undefined") {
    useCRM.getState().setConexion("manual");
    return;
  }
  fuente?.close();
  const es = new EventSource("/api/eventos");
  fuente = es;
  es.addEventListener("listo", () => {
    const st = useCRM.getState();
    if (intentos > 0) void sincronizar(); // recuperar lo que pasó mientras estuvimos desconectados
    intentos = 0;
    st.setConexion("vivo");
  });
  es.addEventListener("cambio", (m) => {
    try {
      alCambio(JSON.parse((m as MessageEvent).data) as EventoCambio);
    } catch {
      /* evento malformado: se ignora */
    }
  });
  es.addEventListener("renovar", () => {
    es.close();
    conectar();
  });
  es.onerror = () => {
    es.close();
    if (fuente === es) fuente = null;
    intentos++;
    const st = useCRM.getState();
    st.setConexion(intentos >= 4 ? "manual" : "sincronizando");
    const espera = Math.min(30_000, 1000 * 2 ** Math.min(intentos, 5));
    if (temporizador) clearTimeout(temporizador);
    temporizador = setTimeout(conectar, espera);
  };
}

function alVolverFoco() {
  if (document.visibilityState !== "visible") return;
  const { conexion } = useCRM.getState();
  if (conexion === "vivo") return;
  if (Date.now() - ultimaResync < 60_000) return;
  void sincronizar();
}

export async function iniciarSincronizacion() {
  try {
    await cargarTodo();
    ultimaResync = Date.now();
  } catch {
    useCRM.getState().setConexion("sinConexion");
    useCRM.setState({ listo: true });
    return;
  }
  conectar();
  document.addEventListener("visibilitychange", alVolverFoco);
  window.addEventListener("online", () => void sincronizar());
  window.addEventListener("offline", () => useCRM.getState().setConexion("sinConexion"));
}
