"use client";
import { create } from "zustand";
import type { Tabla } from "@/config";
import type { EntradaActividad, RegistroBase, RegistrosPorTabla } from "@/tipos";

export type EstadoConexion = "arrancando" | "vivo" | "sincronizando" | "manual" | "sinConexion";

/** Diálogos globales que se pueden abrir desde cualquier lugar (paleta, tarjetas, atajos). */
export type DialogoGlobal =
  | { tipo: "nuevo"; tabla: Tabla; valores?: Record<string, unknown> }
  | { tipo: "agendar"; leadId?: string; clienteId?: string; inicio?: string; responsableId?: string }
  | { tipo: "pago"; pagoId?: string }
  | { tipo: "convertir"; leadId: string }
  | { tipo: "venta"; clienteId?: string }
  | { tipo: "cerrarCita"; citaId: string; estado?: string };

export interface Preferencias {
  luzCursor: boolean;
  inclinacion: boolean;
  fondo: "auto" | "shader" | "css";
}

interface Estado {
  listo: boolean;
  registros: RegistrosPorTabla;
  actividad: EntradaActividad[];
  usuarioId: string | null;
  conexion: EstadoConexion;
  ultimaSincronizacion: string | null;
  /** id de registro -> momento en que cambió. Dispara la onda turquesa una sola vez. */
  pulsos: Record<string, number>;
  /** Contador que sube con cada cambio externo; el indicador de conexión emite un haz. */
  latidos: number;
  /** Pila del panel de registro (historial para volver). */
  panel: { tabla: Tabla; id: string }[];
  paletaAbierta: boolean;
  actividadAbierta: boolean;
  /** Registro con barrido lila tras un cierre ganado. */
  barrido: string | null;
  prefs: Preferencias;
  dialogo: DialogoGlobal | null;
  abrirDialogo: (d: DialogoGlobal | null) => void;

  hidratar: (d: { registros: RegistrosPorTabla; actividad: EntradaActividad[]; usuarioId: string | null }) => void;
  upsert: (tabla: Tabla, r: RegistroBase) => void;
  quitar: (tabla: Tabla, id: string) => void;
  agregarActividad: (a: EntradaActividad) => void;
  pulsar: (id: string) => void;
  latir: () => void;
  setConexion: (c: EstadoConexion) => void;
  marcarSincronizado: () => void;
  abrirPanel: (tabla: Tabla, id: string, apilar?: boolean) => void;
  volverPanel: () => void;
  cerrarPanel: () => void;
  setPaleta: (v: boolean) => void;
  setActividad: (v: boolean) => void;
  setBarrido: (id: string | null) => void;
  setPrefs: (p: Partial<Preferencias>) => void;
}

const vacio: RegistrosPorTabla = { leads: [], citas: [], clientes: [], ventas: [], pagos: [], catalogo: [], equipo: [] };

function leerPrefs(): Preferencias {
  const base: Preferencias = { luzCursor: true, inclinacion: true, fondo: "auto" };
  if (typeof window === "undefined") return base;
  try {
    return { ...base, ...(JSON.parse(localStorage.getItem("crm:prefs") ?? "{}") as Partial<Preferencias>) };
  } catch {
    return base;
  }
}

export const useCRM = create<Estado>((set, get) => ({
  listo: false,
  registros: vacio,
  actividad: [],
  usuarioId: null,
  conexion: "arrancando",
  ultimaSincronizacion: null,
  pulsos: {},
  latidos: 0,
  panel: [],
  paletaAbierta: false,
  actividadAbierta: false,
  barrido: null,
  prefs: leerPrefs(),
  dialogo: null,
  abrirDialogo: (dialogo) => set({ dialogo, paletaAbierta: false }),

  hidratar: (d) =>
    set({ registros: d.registros, actividad: d.actividad, usuarioId: d.usuarioId, listo: true, ultimaSincronizacion: new Date().toISOString() }),
  upsert: (tabla, r) =>
    set((s) => {
      const lista = s.registros[tabla] as RegistroBase[];
      const i = lista.findIndex((x) => x.id === r.id);
      const nueva = i === -1 ? [r, ...lista] : lista.map((x) => (x.id === r.id ? { ...x, ...r } : x));
      return { registros: { ...s.registros, [tabla]: nueva } };
    }),
  quitar: (tabla, id) =>
    set((s) => ({
      registros: { ...s.registros, [tabla]: (s.registros[tabla] as RegistroBase[]).filter((x) => x.id !== id) },
      panel: s.panel.filter((p) => p.id !== id),
    })),
  agregarActividad: (a) => set((s) => (s.actividad.some((x) => x.id === a.id) ? s : { actividad: [a, ...s.actividad].slice(0, 200) })),
  pulsar: (id) => {
    set((s) => ({ pulsos: { ...s.pulsos, [id]: Date.now() } }));
    setTimeout(() => {
      const { pulsos } = get();
      if (pulsos[id] && Date.now() - pulsos[id] >= 1500) {
        const resto = { ...pulsos };
        delete resto[id];
        set({ pulsos: resto });
      }
    }, 1600);
  },
  latir: () => set((s) => ({ latidos: s.latidos + 1 })),
  setConexion: (conexion) => set({ conexion }),
  marcarSincronizado: () => set({ ultimaSincronizacion: new Date().toISOString() }),
  abrirPanel: (tabla, id, apilar = false) =>
    set((s) => ({ panel: apilar ? [...s.panel, { tabla, id }] : [{ tabla, id }], paletaAbierta: false })),
  volverPanel: () => set((s) => ({ panel: s.panel.slice(0, -1) })),
  cerrarPanel: () => set({ panel: [] }),
  setPaleta: (paletaAbierta) => set({ paletaAbierta }),
  setActividad: (actividadAbierta) => set({ actividadAbierta }),
  setBarrido: (barrido) => set({ barrido }),
  setPrefs: (p) => {
    const prefs = { ...get().prefs, ...p };
    try {
      localStorage.setItem("crm:prefs", JSON.stringify(prefs));
    } catch {
      /* almacenamiento bloqueado: la preferencia vale solo esta sesión */
    }
    set({ prefs });
  },
}));

/** Atajo para leer una tabla tipada. */
export function useTabla<T extends Tabla>(t: T): RegistrosPorTabla[T] {
  return useCRM((s) => s.registros[t]);
}

export function buscarRegistro(tabla: Tabla, id: string | null | undefined): RegistroBase | undefined {
  if (!id) return undefined;
  return (useCRM.getState().registros[tabla] as RegistroBase[]).find((r) => r.id === id);
}
