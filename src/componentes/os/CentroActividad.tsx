"use client";
import * as P from "@radix-ui/react-popover";
import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";
import { esquema, type Tabla } from "@/config";
import { useCRM } from "@/cliente/store";
import { esTablaCliente } from "@/cliente/util";
import { Vacio } from "../ui/Vacio";
import { resortePanel } from "../ui/movimiento";

const ORIGEN: Record<string, { texto: string; clase: string }> = {
  sistema: { texto: "sistema", clase: "text-lila border-lila/30" },
  externo: { texto: "base", clase: "text-turquesa border-turquesa/40" },
  agente: { texto: "agente", clase: "text-magenta border-magenta/40" },
  whatsapp: { texto: "whatsapp", clase: "text-bien border-bien/40" },
};

function hace(iso: string) {
  const s = Math.round((Date.now() - Date.parse(iso)) / 1000);
  if (s < 60) return "recién";
  if (s < 3600) return `hace ${Math.round(s / 60)} min`;
  if (s < 86400) return `hace ${Math.round(s / 3600)} h`;
  return `hace ${Math.round(s / 86400)} d`;
}

/** Lista en vivo del registro de actividad, con el origen de cada cambio. */
export function CentroActividad({ abierto, onCambio, children }: { abierto: boolean; onCambio: (v: boolean) => void; children: ReactNode }) {
  const actividad = useCRM((s) => s.actividad);
  const registros = useCRM((s) => s.registros);
  const abrirPanel = useCRM((s) => s.abrirPanel);

  return (
    <P.Root open={abierto} onOpenChange={onCambio}>
      <P.Trigger asChild>{children}</P.Trigger>
      <AnimatePresence>
        {abierto && (
          <P.Portal forceMount>
            <P.Content asChild align="end" sideOffset={10} forceMount>
              <motion.div
                initial={{ opacity: 0, y: -8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1, transition: resortePanel }}
                exit={{ opacity: 0, y: -4, transition: { duration: 0.15 } }}
                style={{ transformOrigin: "var(--radix-popover-content-transform-origin)" }}
                className="flotante z-50 w-[min(380px,calc(100vw-32px))] max-h-[min(520px,70dvh)] overflow-y-auto scroll-fino rounded-[20px] p-2"
              >
                <p className="px-3 pt-2 pb-2 text-[13px] text-texto-2">Actividad</p>
                {actividad.length === 0 ? (
                  <Vacio titulo="Todavía no hay cambios" texto="Cada creación, edición o borrado va a aparecer acá, con su origen." />
                ) : (
                  <ul className="flex flex-col">
                    {actividad.slice(0, 60).map((a) => {
                      const tabla = esTablaCliente(a.tabla) ? (a.tabla as Tabla) : null;
                      const def = tabla ? esquema[tabla] : null;
                      const reg = tabla ? (registros[tabla] as { id: string; [k: string]: unknown }[]).find((r) => r.id === a.registroId) : undefined;
                      const nombre = def && reg ? String(reg[def.campoPrincipal] ?? "") : "";
                      const campos = def
                        ? a.campos.map((col) => def.campos.find((c) => c.columna === col)?.etiqueta ?? (col === "extra" ? "datos extra" : col)).join(", ")
                        : "";
                      const o = ORIGEN[a.origen] ?? ORIGEN.sistema;
                      return (
                        <li key={a.id}>
                          <button
                            disabled={!reg || !tabla}
                            onClick={() => tabla && reg && (abrirPanel(tabla, a.registroId), onCambio(false))}
                            className="w-full text-left flex gap-3 items-start px-3 py-2.5 rounded-[12px] hover:bg-white/[0.05] disabled:hover:bg-transparent"
                          >
                            <span className={`mt-0.5 chip !h-5 !px-2 !text-[10.5px] bg-transparent ${o.clase}`}>{o.texto}</span>
                            <span className="flex-1 min-w-0">
                              <span className="block text-[13px] text-texto truncate">
                                {a.operacion === "crear" ? "Creó" : a.operacion === "eliminar" ? "Eliminó" : "Editó"} {def?.singular.toLowerCase() ?? a.tabla}
                                {nombre ? `: ${nombre}` : ""}
                              </span>
                              {a.operacion === "editar" && campos ? <span className="block text-[12px] text-texto-3 truncate">{campos}</span> : null}
                            </span>
                            <span className="text-[11px] text-texto-3 whitespace-nowrap mt-0.5">{hace(a.fecha)}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </motion.div>
            </P.Content>
          </P.Portal>
        )}
      </AnimatePresence>
    </P.Root>
  );
}
