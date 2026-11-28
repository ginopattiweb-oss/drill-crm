"use client";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import clsx from "clsx";
import { config } from "@/config";
import { useCRM } from "@/cliente/store";
import { porId } from "@/cliente/util";
import { situacionCliente } from "@/lib/metricas";
import { dinero, nuevo } from "@/lib/formato";
import { Tarjeta } from "../ui/Tarjeta";
import { Anillo } from "../graficos/Anillo";
import { Vacio } from "../ui/Vacio";
import { Modulo } from "./Modulo";
import { cascada } from "../ui/movimiento";

export function Clientes() {
  const registros = useCRM((s) => s.registros);
  const abrirPanel = useCRM((s) => s.abrirPanel);
  const abrirDialogo = useCRM((s) => s.abrirDialogo);
  const panelId = useCRM((s) => s.panel[0]?.id);
  const [filtro, setFiltro] = useState({ catalogo: "", estado: "", responsable: "", busqueda: "" });
  const e = config.entidades.clientes;
  const catalogo = porId(registros.catalogo);
  const equipo = porId(registros.equipo);

  const lista = useMemo(
    () =>
      registros.clientes
        .filter(
          (c) =>
            (!filtro.catalogo || c.catalogoId === filtro.catalogo) &&
            (!filtro.estado || c.estado === filtro.estado) &&
            (!filtro.responsable || c.responsableId === filtro.responsable) &&
            (!filtro.busqueda || c.nombre.toLowerCase().includes(filtro.busqueda.toLowerCase())),
        )
        .map((c) => ({ c, s: situacionCliente(registros, c.id) })),
    [registros, filtro],
  );

  return (
    <Modulo
      titulo={e.plural}
      subtitulo={`${lista.length} ${e.plural.toLowerCase()}. ${lista.filter((x) => !x.s.alDia).length} con pagos vencidos.`}
      acciones={
        <button className="boton boton-primario" onClick={() => abrirDialogo({ tipo: "nuevo", tabla: "clientes" })}>
          <Plus size={16} /> {nuevo(e.genero, e.singular)}
        </button>
      }
    >
      <div className="flex flex-wrap gap-2 mb-5">
        <input aria-label="Buscar por nombre" placeholder="Buscar por nombre" className="control !h-10 text-[13px] w-full sm:w-56" value={filtro.busqueda} onChange={(x) => setFiltro((f) => ({ ...f, busqueda: x.target.value }))} />
        <select aria-label={config.entidades.catalogo.singular} className="control !h-10 text-[13px]" value={filtro.catalogo} onChange={(x) => setFiltro((f) => ({ ...f, catalogo: x.target.value }))}>
          <option value="">{config.entidades.catalogo.singular}</option>
          {registros.catalogo.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre}
            </option>
          ))}
        </select>
        <select aria-label="Estado" className="control !h-10 text-[13px]" value={filtro.estado} onChange={(x) => setFiltro((f) => ({ ...f, estado: x.target.value }))}>
          <option value="">Estado</option>
          {config.clientes.estados.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select aria-label={config.roles.seguimiento} className="control !h-10 text-[13px]" value={filtro.responsable} onChange={(x) => setFiltro((f) => ({ ...f, responsable: x.target.value }))}>
          <option value="">{config.roles.seguimiento}</option>
          {registros.equipo
            .filter((m) => m.rol === "seguimiento")
            .map((m) => (
              <option key={m.id} value={m.id}>
                {m.nombre}
              </option>
            ))}
        </select>
      </div>
      {lista.length === 0 ? (
        <Vacio
          titulo={registros.clientes.length ? "Ningún resultado con esos filtros" : `Todavía no hay ${e.plural.toLowerCase()}`}
          texto={registros.clientes.length ? "Probá quitando algún filtro." : `Se crean solos al convertir ${config.entidades.leads.genero === "f" ? "una" : "un"} ${config.entidades.leads.singular.toLowerCase()} desde el Pipeline.`}
        />
      ) : (
        <div className="grid gap-3 md:gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {lista.map(({ c, s }, i) => (
            <motion.div key={c.id} variants={cascada} initial="oculto" animate="visible" custom={Math.min(i, 10)}>
              <motion.div layoutId={`reg-clientes-${c.id}`} data-reg={`clientes-${c.id}`} style={{ opacity: panelId === c.id ? 0 : 1 }}>
                <Tarjeta interactiva registroId={c.id} estado={s.alDia ? "normal" : "atencion"} className="p-5 cursor-pointer h-full">
                  <button className="absolute inset-0 rounded-tarjeta" aria-label={`Abrir ${c.nombre}`} onClick={() => abrirPanel("clientes", c.id)} />
                  <div className="flex items-center gap-4">
                    <Anillo valor={c.progreso} retardo={0.2 + Math.min(i, 10) * 0.05} />
                    <div className="min-w-0">
                      <p className="text-[15px] font-medium truncate">{c.nombre}</p>
                      <p className="text-[12.5px] text-texto-2 truncate">{(c.catalogoId && catalogo.get(c.catalogoId)?.nombre) || "Sin asignar"}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-4">
                    {c.estado && <span className="chip">{c.estado}</span>}
                    <span className={clsx("chip", s.alDia ? "!text-bien !border-bien/30 !bg-bien/[0.08]" : "!text-atencion !border-atencion/40 !bg-atencion/[0.08]")}>
                      {s.alDia ? "Al día" : `Debe ${dinero(s.deuda)}`}
                    </span>
                    {c.responsableId && <span className="ml-auto text-[12px] text-texto-3 truncate">{equipo.get(c.responsableId)?.nombre}</span>}
                  </div>
                </Tarjeta>
              </motion.div>
            </motion.div>
          ))}
        </div>
      )}
    </Modulo>
  );
}
