"use client";
import { motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, Plus } from "lucide-react";
import clsx from "clsx";
import { config } from "@/config";
import { useCRM } from "@/cliente/store";
import { porId } from "@/cliente/util";
import { fechaLocal, formatearFecha, formatearHora, horaLocal, hoyISO, instanteDesdeLocal, lunesDe, sumarDias } from "@/lib/fechas";
import { capitalizar } from "@/lib/formato";
import type { Cita } from "@/tipos";
import { Tarjeta } from "../ui/Tarjeta";
import { Segmentado } from "../ui/Segmentado";
import { Vacio } from "../ui/Vacio";
import { Modulo } from "./Modulo";

const ALTO_HORA = 64;

/** Reparte en carriles las citas que se superponen en el mismo día. */
function carriles(citas: Cita[]) {
  const orden = [...citas].sort((a, b) => a.inicio.localeCompare(b.inicio));
  const finCarril: number[] = [];
  const salida = orden.map((c) => {
    const ini = Date.parse(c.inicio);
    let carril = finCarril.findIndex((f) => f <= ini);
    if (carril === -1) carril = finCarril.length;
    finCarril[carril] = ini + c.duracionMin * 60_000;
    return { c, carril };
  });
  const total = Math.max(1, finCarril.length);
  return salida.map((x) => ({ ...x, total }));
}

function colorCita(c: Cita) {
  if (c.estado === "Realizada") return "bg-bien/[0.1] border-bien/30";
  if (c.estado === "No asistió") return "bg-alerta/[0.1] border-alerta/30";
  if (c.estado === "Cancelada") return "bg-white/[0.03] border-white/10 opacity-60 line-through";
  return "bg-violeta/30 border-lila/40 hover:bg-violeta/40";
}

function Semana({ lunes }: { lunes: string }) {
  const citas = useCRM((s) => s.registros.citas);
  const abrirPanel = useCRM((s) => s.abrirPanel);
  const abrirDialogo = useCRM((s) => s.abrirDialogo);
  const hoy = hoyISO();
  const dias = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
  const ini = config.citas.horaInicio;
  const fin = config.citas.horaFin;
  const horas = Array.from({ length: fin - ini }, (_, i) => ini + i);
  const [ahora, setAhora] = useState(() => horaLocal(new Date().toISOString()));
  useEffect(() => {
    const i = setInterval(() => setAhora(horaLocal(new Date().toISOString())), 30_000);
    return () => clearInterval(i);
  }, []);
  const porDia = useMemo(() => {
    const m = new Map<string, Cita[]>();
    for (const c of citas) {
      const d = fechaLocal(new Date(c.inicio));
      if (!m.has(d)) m.set(d, []);
      m.get(d)!.push(c);
    }
    return m;
  }, [citas]);

  return (
    <Tarjeta className="p-0 overflow-hidden">
      <div className="overflow-x-auto scroll-fino">
        <div className="min-w-[860px]">
          <div className="grid grid-cols-[56px_repeat(7,1fr)] border-b border-white/[0.07]">
            <span />
            {dias.map((d) => (
              <div key={d} className={clsx("px-3 py-3 text-[12.5px]", d === hoy ? "text-white" : "text-texto-2")}>
                <span>{capitalizar(formatearFecha(d, { weekday: "short" }).replace(".", ""))}</span>{" "}
                <span className={clsx("num inline-grid place-items-center size-7 rounded-full ml-1", d === hoy && "bg-violeta text-white font-semibold")}>{Number(d.slice(8))}</span>
              </div>
            ))}
          </div>
          <div className="relative grid grid-cols-[56px_repeat(7,1fr)]" style={{ height: horas.length * ALTO_HORA }}>
            <div>
              {horas.map((h) => (
                <div key={h} className="text-[11px] text-texto-3 num text-right pr-2 -translate-y-2" style={{ height: ALTO_HORA }}>
                  {String(h).padStart(2, "0")}:00
                </div>
              ))}
            </div>
            {dias.map((d) => (
              <div key={d} className={clsx("relative border-l border-white/[0.06]", d === hoy && "bg-violeta/[0.06]")}>
                {horas.map((h) => (
                  <button
                    key={h}
                    aria-label={`Agendar el ${formatearFecha(d)} a las ${h}:00`}
                    onClick={() => abrirDialogo({ tipo: "agendar", inicio: instanteDesdeLocal(d, `${h}:00`) })}
                    className="block w-full border-t border-white/[0.05] hover:bg-white/[0.03] focus-visible:bg-white/[0.05] group"
                    style={{ height: ALTO_HORA }}
                  >
                    <Plus size={14} className="mx-auto text-texto-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                ))}
                {carriles(porDia.get(d) ?? []).map(({ c, carril, total }, i) => {
                  const h = horaLocal(c.inicio);
                  if (h < ini || h >= fin) return null;
                  return (
                    <motion.button
                      key={c.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0, transition: { delay: 0.15 + i * 0.04, duration: 0.4 } }}
                      onClick={() => abrirPanel("citas", c.id)}
                      className={clsx("absolute rounded-[10px] border px-2 py-1 text-left overflow-hidden transition-colors", colorCita(c))}
                      style={{
                        top: (h - ini) * ALTO_HORA + 1,
                        height: Math.max(28, (c.duracionMin / 60) * ALTO_HORA - 3),
                        left: `calc(${(carril / total) * 100}% + 4px)`,
                        width: `calc(${100 / total}% - 8px)`,
                      }}
                    >
                      <p className="text-[11.5px] font-medium truncate">{c.titulo}</p>
                      <p className="text-[11px] text-texto-2 num">{formatearHora(c.inicio)}</p>
                    </motion.button>
                  );
                })}
                {d === hoy && ahora >= ini && ahora < fin && (
                  <div className="absolute inset-x-0 h-px bg-turquesa shadow-[0_0_10px_rgba(45,226,200,.9)] pointer-events-none" style={{ top: (ahora - ini) * ALTO_HORA }}>
                    <span className="absolute -left-1 -top-[3.5px] size-2 rounded-full bg-turquesa" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </Tarjeta>
  );
}

function Lista() {
  const citas = useCRM((s) => s.registros.citas);
  const equipo = useCRM((s) => s.registros.equipo);
  const abrirPanel = useCRM((s) => s.abrirPanel);
  const abrirDialogo = useCRM((s) => s.abrirDialogo);
  const m = porId(equipo);
  const ahora = new Date(Date.now() - 2 * 3600_000).toISOString();
  const proximas = citas.filter((c) => c.inicio >= ahora || c.estado === "Agendada").sort((a, b) => a.inicio.localeCompare(b.inicio));
  if (!proximas.length) return <Vacio titulo={`No hay ${config.entidades.citas.plural.toLowerCase()} próximas`} texto="Hacé clic en Agendar para sumar una." />;
  let diaPrevio = "";
  return (
    <div className="grid gap-2">
      {proximas.map((c, i) => {
        const d = fechaLocal(new Date(c.inicio));
        const cabecera = d !== diaPrevio;
        diaPrevio = d;
        const r = c.responsableId ? m.get(c.responsableId) : undefined;
        return (
          <div key={c.id}>
            {cabecera && <p className="etiqueta mt-4 mb-2 first:mt-0">{capitalizar(formatearFecha(d, { weekday: "long", day: "numeric", month: "long" }))}</p>}
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i, 12) * 0.04, duration: 0.4 } }}>
              <Tarjeta registroId={c.id} className="p-3.5 md:px-4">
                <div className="flex flex-wrap items-center gap-3">
                  <time className="num text-[14px] text-numero w-12">{formatearHora(c.inicio)}</time>
                  <button className="min-w-0 flex-1 text-left" onClick={() => abrirPanel("citas", c.id)}>
                    <p className="text-[14px] truncate">{c.titulo}</p>
                    <p className="text-[12px] text-texto-3 truncate">
                      {c.estado}
                      {r ? ` · ${r.nombre}` : ""}
                      {c.resultado ? ` · ${c.resultado}` : ""}
                    </p>
                  </button>
                  <div className="flex flex-wrap gap-1.5">
                    {c.link && !config.citas.presencial && (
                      <a href={c.link} target="_blank" rel="noreferrer" className="boton !min-h-9 !h-9 !px-3 text-[12px]">
                        <ExternalLink size={13} /> Abrir link
                      </a>
                    )}
                    {c.estado === "Agendada" && (
                      <>
                        <button className="boton !min-h-9 !h-9 !px-3 text-[12px]" onClick={() => abrirDialogo({ tipo: "cerrarCita", citaId: c.id, estado: "Realizada" })}>
                          Realizada
                        </button>
                        <button className="boton !min-h-9 !h-9 !px-3 text-[12px]" onClick={() => abrirDialogo({ tipo: "cerrarCita", citaId: c.id, estado: "No asistió" })}>
                          No asistió
                        </button>
                        <button className="boton boton-fantasma !min-h-9 !h-9 !px-3 text-[12px]" onClick={() => abrirPanel("citas", c.id)}>
                          Reagendar
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </Tarjeta>
            </motion.div>
          </div>
        );
      })}
    </div>
  );
}

export function Agenda() {
  const [vista, setVista] = useState<"semana" | "lista">("semana");
  const [lunes, setLunes] = useState(() => lunesDe(hoyISO()));
  const abrirDialogo = useCRM((s) => s.abrirDialogo);
  const e = config.entidades.citas;
  return (
    <Modulo
      titulo={e.plural}
      subtitulo={vista === "semana" ? `Semana del ${formatearFecha(lunes, { day: "numeric", month: "long" })}. Hacé clic en un hueco para agendar.` : `Próximas ${e.plural.toLowerCase()} y las que quedaron sin cerrar.`}
      acciones={
        <>
          {vista === "semana" && (
            <div className="flex items-center gap-1">
              <button className="boton !px-2.5" aria-label="Semana anterior" onClick={() => setLunes((l) => sumarDias(l, -7))}>
                <ChevronLeft size={16} />
              </button>
              <button className="boton text-[13px]" onClick={() => setLunes(lunesDe(hoyISO()))}>
                Hoy
              </button>
              <button className="boton !px-2.5" aria-label="Semana siguiente" onClick={() => setLunes((l) => sumarDias(l, 7))}>
                <ChevronRight size={16} />
              </button>
            </div>
          )}
          <Segmentado etiqueta="Vista" valor={vista} onCambio={setVista} opciones={[{ valor: "semana", texto: "Semana" }, { valor: "lista", texto: "Lista" }]} />
          <button className="boton boton-primario" onClick={() => abrirDialogo({ tipo: "agendar" })}>
            <Plus size={16} /> Agendar {e.singular.toLowerCase()}
          </button>
        </>
      }
    >
      {vista === "semana" ? <Semana lunes={lunes} /> : <Lista />}
    </Modulo>
  );
}
