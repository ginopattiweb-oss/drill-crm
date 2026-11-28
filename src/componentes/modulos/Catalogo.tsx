"use client";
import { motion } from "motion/react";
import { useMemo } from "react";
import { Plus } from "lucide-react";
import { config, esquema } from "@/config";
import { useCRM } from "@/cliente/store";
import { dinero, nuevo } from "@/lib/formato";
import { Tarjeta } from "../ui/Tarjeta";
import { Vacio } from "../ui/Vacio";
import { mostrarValor } from "../os/ControlCampo";
import { Modulo } from "./Modulo";
import { cascada } from "../ui/movimiento";

const extras = esquema.catalogo.campos.filter((c) => c.extra).slice(0, 4);

export function Catalogo() {
  const registros = useCRM((s) => s.registros);
  const abrirPanel = useCRM((s) => s.abrirPanel);
  const abrirDialogo = useCRM((s) => s.abrirDialogo);
  const panelId = useCRM((s) => s.panel[0]?.id);
  const e = config.entidades;
  const items = useMemo(
    () =>
      registros.catalogo.map((it) => {
        const clientes = registros.clientes.filter((c) => c.catalogoId === it.id);
        const activos = clientes.filter((c) => c.estado !== config.clientes.estados[config.clientes.estados.length - 1]).length;
        const ingresos = registros.ventas.filter((v) => v.catalogoId === it.id && v.estado !== "Cancelada").reduce((a, v) => a + v.monto, 0);
        const ganada = config.pipeline.etapas.find((x) => x.tipo === "ganada")?.id;
        const perdida = config.pipeline.etapas.find((x) => x.tipo === "perdida")?.id;
        const interesados = registros.leads.filter((l) => l.catalogoId === it.id && l.etapa !== ganada && l.etapa !== perdida).length;
        return { it, activos, ingresos, interesados };
      }),
    [registros],
  );

  return (
    <Modulo
      titulo={e.catalogo.plural}
      subtitulo={`Lo que vende ${config.marca.negocio}, con su rendimiento acumulado.`}
      acciones={
        <button className="boton boton-primario" onClick={() => abrirDialogo({ tipo: "nuevo", tabla: "catalogo" })}>
          <Plus size={16} /> {nuevo(e.catalogo.genero, e.catalogo.singular)}
        </button>
      }
    >
      {items.length === 0 ? (
        <Vacio titulo={`Todavía no hay ${e.catalogo.plural.toLowerCase()}`} texto="Cargá lo que vendés para asignarlo a cada venta." />
      ) : (
        <div className="grid gap-4 md:gap-5 md:grid-cols-2">
          {items.map(({ it, activos, ingresos, interesados }, i) => (
            <motion.div key={it.id} variants={cascada} initial="oculto" animate="visible" custom={i}>
              <motion.div layoutId={`reg-catalogo-${it.id}`} data-reg={`catalogo-${it.id}`} style={{ opacity: panelId === it.id ? 0 : 1 }} className="h-full">
                <Tarjeta interactiva registroId={it.id} className="p-6 h-full">
                  <button className="absolute inset-0 rounded-tarjeta" aria-label={`Abrir ${it.nombre}`} onClick={() => abrirPanel("catalogo", it.id)} />
                  <div className="flex items-start gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-[19px] font-semibold tracking-[-0.03em]">{it.nombre}</p>
                      {it.descripcion && <p className="text-[13px] text-texto-2 mt-1">{it.descripcion}</p>}
                    </div>
                    {!it.activo && <span className="chip">Pausado</span>}
                  </div>
                  <p className="cifra mt-5">{it.precio ? dinero(it.precio) : "Sin precio"}</p>
                  {extras.some((c) => it[c.clave]) && (
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {extras.map((c) => (it[c.clave] ? <span key={c.clave} className="chip">{c.tipo === "numero" ? `${c.etiqueta}: ${mostrarValor(c, it[c.clave])}` : mostrarValor(c, it[c.clave])}</span> : null))}
                    </div>
                  )}
                  <div className="grid grid-cols-3 gap-3 mt-6 pt-5 border-t border-white/[0.07]">
                    <div>
                      <p className="text-[11.5px] text-texto-3">{e.clientes.plural} activos</p>
                      <p className="num text-[18px] font-semibold text-numero mt-0.5">{activos}</p>
                    </div>
                    <div>
                      <p className="text-[11.5px] text-texto-3">Ingresos</p>
                      <p className="num text-[18px] font-semibold text-numero mt-0.5">{dinero(ingresos)}</p>
                    </div>
                    <div>
                      <p className="text-[11.5px] text-texto-3">Interesados</p>
                      <p className="num text-[18px] font-semibold text-numero mt-0.5">{interesados}</p>
                    </div>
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
