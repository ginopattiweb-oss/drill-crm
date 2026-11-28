import "server-only";
import type pg from "pg";
import { esTabla, obtenerRegistro } from "./repositorio";
import { clienteDirecto, consulta } from "./db";
import type { EntradaActividad, EventoCambio } from "@/tipos";

/**
 * Tiempo real sin polling.
 *
 * Cada cambio en Postgres dispara un trigger que hace NOTIFY en el canal "crm_cambios"
 * (ver migraciones/001_inicial.sql). Este módulo mantiene UNA conexión LISTEN por proceso
 * y reparte cada cambio a todas las pestañas conectadas por Server-Sent Events.
 *
 * Cuando no queda ninguna pestaña escuchando, la conexión se cierra a los 30 segundos para
 * que Neon pueda suspender la base y no consuma horas de cómputo.
 */

type Suscriptor = (e: EventoCambio) => void;

interface Estado {
  cliente: pg.Client | null;
  conectando: Promise<void> | null;
  suscriptores: Set<Suscriptor>;
  temporizadorCierre: ReturnType<typeof setTimeout> | null;
  ultimoEvento: string | null;
}

const g = globalThis as unknown as { __crmEventos?: Estado };
const estado: Estado = (g.__crmEventos ??= {
  cliente: null,
  conectando: null,
  suscriptores: new Set(),
  temporizadorCierre: null,
  ultimoEvento: null,
});

export function filaAActividad(f: Record<string, unknown>): EntradaActividad {
  return {
    id: f.id as number,
    fecha: f.fecha as string,
    tabla: f.tabla as string,
    registroId: f.registro_id as string,
    operacion: f.operacion as EntradaActividad["operacion"],
    campos: (f.campos as string[]) ?? [],
    origen: f.origen as EntradaActividad["origen"],
    usuarioId: (f.usuario_id as string) ?? null,
    resumen: (f.resumen as string) ?? null,
  };
}

async function alNotificar(msg: pg.Notification) {
  if (!msg.payload) return;
  let p: { tabla: string; id: string; op: "crear" | "editar" | "eliminar"; actividad: number };
  try {
    p = JSON.parse(msg.payload);
  } catch {
    return;
  }
  if (!esTabla(p.tabla)) return;
  const act = await consulta("select * from actividad where id = $1", [p.actividad]);
  const actividad = act.rows[0] ? filaAActividad(act.rows[0]) : null;
  let evento: EventoCambio;
  if (p.op === "eliminar") {
    evento = { tipo: "cambio", tabla: p.tabla, op: "eliminar", id: p.id, actividad };
  } else {
    const registro = await obtenerRegistro(p.tabla, p.id);
    if (!registro) return;
    evento = { tipo: "cambio", tabla: p.tabla, op: p.op, registro, actividad };
  }
  estado.ultimoEvento = new Date().toISOString();
  for (const s of estado.suscriptores) s(evento);
}

async function conectar() {
  if (estado.cliente) return;
  if (estado.conectando) return estado.conectando;
  estado.conectando = (async () => {
    const c = clienteDirecto();
    c.on("notification", (m) => void alNotificar(m).catch((e) => console.error("[eventos]", (e as Error).message)));
    c.on("error", () => {
      estado.cliente = null;
      // Reintento suave si todavía hay alguien escuchando.
      if (estado.suscriptores.size) setTimeout(() => void conectar().catch(() => {}), 3000);
    });
    c.on("end", () => {
      if (estado.cliente === c) estado.cliente = null;
    });
    await c.connect();
    await c.query("listen crm_cambios");
    estado.cliente = c;
  })().finally(() => {
    estado.conectando = null;
  });
  return estado.conectando;
}

export async function suscribir(fn: Suscriptor): Promise<() => void> {
  if (estado.temporizadorCierre) {
    clearTimeout(estado.temporizadorCierre);
    estado.temporizadorCierre = null;
  }
  estado.suscriptores.add(fn);
  await conectar();
  return () => {
    estado.suscriptores.delete(fn);
    if (!estado.suscriptores.size && !estado.temporizadorCierre) {
      estado.temporizadorCierre = setTimeout(() => {
        estado.temporizadorCierre = null;
        if (estado.suscriptores.size) return;
        const c = estado.cliente;
        estado.cliente = null;
        void c?.end().catch(() => {});
      }, 30_000);
    }
  };
}

export function estadoTiempoReal() {
  return {
    escuchando: Boolean(estado.cliente),
    pestañas: estado.suscriptores.size,
    ultimoEvento: estado.ultimoEvento,
  };
}
