import { esquema, TABLAS, type Tabla } from "@/config";
import type { RegistroBase } from "@/tipos";

export const esTablaCliente = (t: string): t is Tabla => (TABLAS as readonly string[]).includes(t);

export function nombreRegistro(tabla: Tabla, r: RegistroBase | undefined | null): string {
  if (!r) return "";
  return String(r[esquema[tabla].campoPrincipal] ?? "");
}

export function porId<T extends { id: string }>(lista: T[]): Map<string, T> {
  return new Map(lista.map((x) => [x.id, x]));
}
