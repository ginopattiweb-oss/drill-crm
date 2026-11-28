import type { ConfigEntrada } from "../src/config/tipos";

/**
 * Un preset es el punto de partida para un rubro: la configuración más los datos de ejemplo
 * que se cargan con `npm run db:semilla` para que el CRM se vea vivo desde el primer minuto.
 */
export interface Preset {
  config: ConfigEntrada;
  semilla: SemillaPreset;
}

export interface SemillaPreset {
  catalogo: { nombre: string; precio: number; descripcion: string; extra?: Record<string, unknown> }[];
  equipo: { nombre: string; rol: "cierre" | "prospeccion" | "seguimiento" }[];
  /** Nombres de personas o empresas para leads y clientes. */
  nombres: string[];
  /** Cómo se titula una cita para un lead dado. */
  tituloCita: (nombreLead: string, catalogo: string) => string;
  /** Valores de ejemplo para los campos extra de cada tabla (se elige uno al azar por registro). */
  extras?: Partial<Record<"leads" | "clientes" | "citas" | "ventas", () => Record<string, unknown>>>;
}

export function elegir<T>(lista: readonly T[]): T {
  return lista[Math.floor(Math.random() * lista.length)];
}
