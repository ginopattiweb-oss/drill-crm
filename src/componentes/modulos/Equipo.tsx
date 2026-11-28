"use client";
import { motion } from "motion/react";
import { useMemo } from "react";
import { Plus } from "lucide-react";
import { config, nombreRol } from "@/config";
import { useCRM } from "@/cliente/store";
import { metricasMiembro } from "@/lib/metricas";
import { dinero, iniciales, nuevo } from "@/lib/formato";
import { Tarjeta } from "../ui/Tarjeta";
import { MiniGrafico } from "../graficos/MiniGrafico";
import { Modulo } from "./Modulo";
import { cascada } from "../ui/movimiento";

function Metrica({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div>
      <p className="text-[11.5px] text-texto-3">{etiqueta}</p>
      <p className="num text-[18px] font-semibold tracking-[-0.02em] text-numero mt-0.5">{valor}</p>
    </div>
  );
}

export function Equipo() {
  const registros = useCRM((s) => s.registros);
  const abrirPanel = useCRM((s) => s.abrirPanel);
  const abrirDialogo = useCRM((s) => s.abrirDialogo);
  const miembros = useMemo(
    () =>
      registros.equipo
        .filter((m) => m.rol !== "admin")
        .map((m) => ({ m, x: metricasMiembro(registros, m.id) }))
        .sort((a, b) => ["cierre", "prospeccion", "seguimiento"].indexOf(a.m.rol) - ["cierre", "prospeccion", "seguimiento"].indexOf(b.m.rol)),
    [registros],
  );
  const e = config.entidades;

  return (
    <Modulo
      titulo={e.equipo.plural}
      subtitulo="Desempeño de este mes según el rol de cada persona. El minigráfico muestra las últimas 8 semanas."
      acciones={
        <button className="boton boton-primario" onClick={() => abrirDialogo({ tipo: "nuevo", tabla: "equipo" })}>
          <Plus size={16} /> {nuevo(e.equipo.genero, e.equipo.singular)}
        </button>
      }
    >
      <div className="grid gap-3 md:gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {miembros.map(({ m, x }, i) => (
          <motion.div key={m.id} variants={cascada} initial="oculto" animate="visible" custom={i}>
            <Tarjeta interactiva registroId={m.id} className="p-5 h-full">
              <button className="absolute inset-0 rounded-tarjeta" aria-label={`Abrir ${m.nombre}`} onClick={() => abrirPanel("equipo", m.id)} />
              <div className="flex items-center gap-3">
                <span className="size-11 rounded-full bg-gradient-to-br from-violeta/60 to-magenta/40 border border-lila/30 grid place-items-center text-[13px] font-semibold">{iniciales(m.nombre)}</span>
                <div className="min-w-0">
                  <p className="text-[15px] font-medium truncate">{m.nombre}</p>
                  <p className="text-[12.5px] text-texto-2">{nombreRol(config, m.rol)}</p>
                </div>
                {!m.activo && <span className="chip ml-auto">Inactivo</span>}
              </div>
              {x && (
                <>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-3 mt-5">
                    {x.tipo === "cierre" && (
                      <>
                        <Metrica etiqueta={`${e.citas.plural} realizadas`} valor={String(x.citas)} />
                        <Metrica etiqueta="Cierres" valor={String(x.cierres)} />
                        <Metrica etiqueta="Tasa de cierre" valor={`${Math.round(x.tasa)}%`} />
                        <Metrica etiqueta="Ingresos" valor={dinero(x.ingresos)} />
                      </>
                    )}
                    {x.tipo === "prospeccion" && (
                      <>
                        <Metrica etiqueta={`${e.leads.plural} asignados`} valor={String(x.leads)} />
                        <Metrica etiqueta={`${e.citas.plural} agendadas`} valor={String(x.citas)} />
                      </>
                    )}
                    {x.tipo === "seguimiento" && (
                      <>
                        <Metrica etiqueta={`${e.clientes.plural} a cargo`} valor={String(x.clientes)} />
                        <Metrica etiqueta="Progreso promedio" valor={`${Math.round(x.progreso)}%`} />
                      </>
                    )}
                  </div>
                  <div className="mt-4">
                    <MiniGrafico datos={x.serie} alto={40} retardo={0.3 + i * 0.06} />
                  </div>
                </>
              )}
            </Tarjeta>
          </motion.div>
        ))}
      </div>
    </Modulo>
  );
}
