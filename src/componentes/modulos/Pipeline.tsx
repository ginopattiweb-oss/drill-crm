"use client";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import clsx from "clsx";
import { config, esquema } from "@/config";
import { useCRM } from "@/cliente/store";
import { guardar } from "@/cliente/api";
import { porId } from "@/cliente/util";
import { diasSinContacto } from "@/lib/metricas";
import { hoyISO } from "@/lib/fechas";
import { iniciales, nuevo } from "@/lib/formato";
import type { Lead } from "@/tipos";
import { Tarjeta } from "../ui/Tarjeta";
import { Segmentado } from "../ui/Segmentado";
import { Numero } from "../ui/Numero";
import { Vacio } from "../ui/Vacio";
import { mostrarValor } from "../os/ControlCampo";
import { Modulo } from "./Modulo";
import { resorteIndicador } from "../ui/movimiento";

const destacados = esquema.leads.campos.filter((c) => c.extra && c.destacado).slice(0, 2);

function ContenidoTarjeta({ lead }: { lead: Lead }) {
  const catalogo = useCRM((s) => s.registros.catalogo);
  const equipo = useCRM((s) => s.registros.equipo);
  const item = catalogo.find((c) => c.id === lead.catalogoId);
  const resp = equipo.find((m) => m.id === lead.responsableId);
  const dias = diasSinContacto(lead.ultimoContacto, hoyISO());
  const tarde = dias !== null && dias > config.pipeline.diasAlertaContacto;
  return (
    <>
      <div className="flex items-start gap-2">
        <p className="text-[14px] font-medium leading-snug flex-1 min-w-0 truncate">{lead.nombre}</p>
        {lead.interes ? (
          <span className="flex gap-0.5 mt-1.5 shrink-0" aria-label={`Interés ${lead.interes} de 5`}>
            {[1, 2, 3, 4, 5].map((n) => (
              <span key={n} className={clsx("size-1.5 rounded-full", n <= Number(lead.interes) ? "bg-lila" : "bg-white/15")} />
            ))}
          </span>
        ) : null}
      </div>
      {item && <p className="text-[12.5px] text-texto-2 truncate mt-1">{item.nombre}</p>}
      {destacados.map((c) =>
        lead[c.clave] ? (
          <p key={c.clave} className="text-[12px] text-texto-3 truncate">
            {c.etiqueta}: {mostrarValor(c, lead[c.clave])}
          </p>
        ) : null,
      )}
      <div className="flex items-center gap-2 mt-3">
        {resp ? (
          <span className="size-6 rounded-full bg-white/[0.08] border border-lila/20 grid place-items-center text-[10px] font-semibold" title={resp.nombre}>
            {iniciales(resp.nombre)}
          </span>
        ) : (
          <span className="text-[11px] text-texto-3">Sin responsable</span>
        )}
        {dias !== null && (
          <span className={clsx("ml-auto text-[11.5px] num", tarde ? "text-atencion" : "text-texto-3")}>{dias === 0 ? "contacto hoy" : `hace ${dias} d`}</span>
        )}
      </div>
    </>
  );
}

function TarjetaLead({ lead }: { lead: Lead }) {
  const abrirPanel = useCRM((s) => s.abrirPanel);
  const panelAbierto = useCRM((s) => s.panel[0]?.id === lead.id);
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: lead.id });
  return (
    <motion.div layout="position" layoutId={`reg-leads-${lead.id}`} transition={resorteIndicador} style={{ opacity: isDragging || panelAbierto ? 0 : 1 }} data-reg={`leads-${lead.id}`}>
      <div ref={setNodeRef} {...attributes} {...listeners} role="button" aria-roledescription="tarjeta arrastrable" aria-label={`${lead.nombre}. Enter para abrir, espacio para mover.`} onClick={() => abrirPanel("leads", lead.id)} onKeyDown={(e) => {
        if (e.key === "Enter") abrirPanel("leads", lead.id);
        listeners?.onKeyDown?.(e);
      }} className="touch-manipulation rounded-tarjeta">
        <Tarjeta interactiva registroId={lead.id} className="p-3.5 cursor-grab active:cursor-grabbing">
          <ContenidoTarjeta lead={lead} />
        </Tarjeta>
      </div>
    </motion.div>
  );
}

function Columna({ id, nombre, tipo, leads }: { id: string; nombre: string; tipo: string; leads: Lead[] }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  const abrirDialogo = useCRM((s) => s.abrirDialogo);
  return (
    <section
      ref={setNodeRef}
      aria-label={nombre}
      className={clsx(
        "flex flex-col w-[272px] shrink-0 rounded-[20px] p-2 transition-colors duration-300",
        isOver ? "bg-violeta/[0.14] ring-1 ring-lila/40" : "bg-white/[0.025]",
      )}
    >
      <header className="flex items-center gap-2 px-2 pt-1.5 pb-3">
        <span className={clsx("size-2 rounded-full", tipo === "ganada" ? "bg-bien" : tipo === "perdida" ? "bg-texto-3" : "bg-lila")} />
        <h2 className="text-[13.5px] font-medium truncate">{nombre}</h2>
        <Numero valor={leads.length} className="ml-auto text-[12.5px] text-texto-2 num" />
        {tipo === "abierta" && (
          <button className="boton boton-fantasma !min-h-8 !h-8 !px-1.5 -mr-1" aria-label={`Agregar en ${nombre}`} onClick={() => abrirDialogo({ tipo: "nuevo", tabla: "leads", valores: { etapa: id } })}>
            <Plus size={15} />
          </button>
        )}
      </header>
      <div className="flex flex-col gap-2 min-h-24 overflow-y-auto scroll-fino max-h-[calc(100dvh-330px)] md:max-h-[calc(100dvh-380px)] p-0.5">
        <AnimatePresence initial={false}>
          {leads.map((l) => (
            <TarjetaLead key={l.id} lead={l} />
          ))}
        </AnimatePresence>
        {leads.length === 0 && <p className="text-[12px] text-texto-3 text-center py-6">Soltá una tarjeta acá</p>}
      </div>
    </section>
  );
}

function Lista({ leads }: { leads: Lead[] }) {
  const abrirPanel = useCRM((s) => s.abrirPanel);
  const equipo = useCRM((s) => s.registros.equipo);
  const catalogo = useCRM((s) => s.registros.catalogo);
  const etapas = porId(config.pipeline.etapas);
  const m = porId(equipo);
  const c = porId(catalogo);
  return (
    <Tarjeta className="p-2 overflow-x-auto">
      <table className="w-full text-[13.5px] min-w-[720px]">
        <thead>
          <tr className="text-left text-texto-3 text-[12px]">
            <th className="font-normal px-3 py-2.5">Nombre</th>
            <th className="font-normal px-3 py-2.5">Etapa</th>
            <th className="font-normal px-3 py-2.5">{config.entidades.catalogo.singular}</th>
            <th className="font-normal px-3 py-2.5">Responsable</th>
            <th className="font-normal px-3 py-2.5">Fuente</th>
            <th className="font-normal px-3 py-2.5 text-right">Último contacto</th>
          </tr>
        </thead>
        <tbody>
          {leads.map((l) => {
            const d = diasSinContacto(l.ultimoContacto);
            return (
              <motion.tr layoutId={`reg-leads-${l.id}`} transition={resorteIndicador} key={l.id} onClick={() => abrirPanel("leads", l.id)} className="cursor-pointer hover:bg-white/[0.04] border-t border-white/[0.05]">
                <td className="px-3 py-3 font-medium">
                  <button className="text-left outline-offset-2" onClick={(e) => (e.stopPropagation(), abrirPanel("leads", l.id))}>
                    {l.nombre}
                  </button>
                </td>
                <td className="px-3 py-3 text-texto-2">{etapas.get(l.etapa)?.nombre ?? l.etapa}</td>
                <td className="px-3 py-3 text-texto-2">{(l.catalogoId && c.get(l.catalogoId)?.nombre) || ""}</td>
                <td className="px-3 py-3 text-texto-2">{(l.responsableId && m.get(l.responsableId)?.nombre) || ""}</td>
                <td className="px-3 py-3 text-texto-2">{l.fuente}</td>
                <td className={clsx("px-3 py-3 text-right num", d !== null && d > config.pipeline.diasAlertaContacto ? "text-atencion" : "text-texto-2")}>{d === null ? "" : d === 0 ? "hoy" : `hace ${d} d`}</td>
              </motion.tr>
            );
          })}
        </tbody>
      </table>
    </Tarjeta>
  );
}

export function Pipeline() {
  const leads = useCRM((s) => s.registros.leads);
  const equipo = useCRM((s) => s.registros.equipo);
  const catalogo = useCRM((s) => s.registros.catalogo);
  const abrirDialogo = useCRM((s) => s.abrirDialogo);
  const [vista, setVista] = useState<"tablero" | "lista">("tablero");
  const [filtro, setFiltro] = useState({ responsable: "", fuente: "", catalogo: "" });
  const [arrastrado, setArrastrado] = useState<Lead | null>(null);

  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor),
  );

  const filtrados = useMemo(
    () =>
      leads.filter(
        (l) =>
          (!filtro.responsable || l.responsableId === filtro.responsable) &&
          (!filtro.fuente || l.fuente === filtro.fuente) &&
          (!filtro.catalogo || l.catalogoId === filtro.catalogo),
      ),
    [leads, filtro],
  );

  const alSoltar = (e: DragEndEvent) => {
    setArrastrado(null);
    const lead = leads.find((l) => l.id === e.active.id);
    const destino = e.over?.id as string | undefined;
    if (!lead || !destino || destino === lead.etapa) return;
    const etapa = config.pipeline.etapas.find((x) => x.id === destino);
    if (etapa?.tipo === "ganada") {
      abrirDialogo({ tipo: "convertir", leadId: lead.id });
      return;
    }
    void guardar("leads", lead.id, { etapa: destino, ultimoContacto: hoyISO() });
  };

  const selector = (valor: string, campo: keyof typeof filtro, etiqueta: string, opciones: { v: string; t: string }[]) => (
    <select aria-label={etiqueta} className="control !h-10 text-[13px] max-w-[180px]" value={valor} onChange={(e) => setFiltro((f) => ({ ...f, [campo]: e.target.value }))}>
      <option value="">{etiqueta}</option>
      {opciones.map((o) => (
        <option key={o.v} value={o.v}>
          {o.t}
        </option>
      ))}
    </select>
  );

  return (
    <Modulo
      titulo="Pipeline"
      subtitulo={`${filtrados.length} ${config.entidades.leads.plural.toLowerCase()} en juego. Arrastrá una tarjeta para cambiarla de etapa.`}
      acciones={
        <>
          <Segmentado
            etiqueta="Vista"
            valor={vista}
            onCambio={setVista}
            opciones={[
              { valor: "tablero", texto: "Tablero" },
              { valor: "lista", texto: "Lista" },
            ]}
          />
          <button className="boton boton-primario" onClick={() => abrirDialogo({ tipo: "nuevo", tabla: "leads" })}>
            <Plus size={16} /> {nuevo(config.entidades.leads.genero, config.entidades.leads.singular)}
          </button>
        </>
      }
    >
      <div className="flex flex-wrap gap-2 mb-5">
        {selector(filtro.responsable, "responsable", "Responsable", equipo.filter((m) => m.rol !== "admin").map((m) => ({ v: m.id, t: m.nombre })))}
        {selector(filtro.fuente, "fuente", "Fuente", config.pipeline.fuentes.map((f) => ({ v: f, t: f })))}
        {selector(filtro.catalogo, "catalogo", config.entidades.catalogo.singular, catalogo.map((c) => ({ v: c.id, t: c.nombre })))}
        {(filtro.responsable || filtro.fuente || filtro.catalogo) && (
          <button className="boton boton-fantasma !min-h-10 text-[13px]" onClick={() => setFiltro({ responsable: "", fuente: "", catalogo: "" })}>
            Limpiar filtros
          </button>
        )}
      </div>

      {leads.length === 0 ? (
        <Vacio
          titulo={`Todavía no hay ${config.entidades.leads.plural.toLowerCase()}`}
          texto="Cargá el primero y empezá a moverlo por las etapas."
          accion={
            <button className="boton boton-primario" onClick={() => abrirDialogo({ tipo: "nuevo", tabla: "leads" })}>
              {nuevo(config.entidades.leads.genero, config.entidades.leads.singular)}
            </button>
          }
        />
      ) : (
        <LayoutGroup id="pipeline">
          {vista === "tablero" ? (
            <DndContext sensors={sensores} onDragStart={(e: DragStartEvent) => setArrastrado(leads.find((l) => l.id === e.active.id) ?? null)} onDragEnd={alSoltar} onDragCancel={() => setArrastrado(null)}>
              <div className="flex gap-3 overflow-x-auto scroll-fino pb-3 -mx-4 px-4 md:-mx-8 md:px-8">
                {config.pipeline.etapas.map((e) => (
                  <Columna key={e.id} id={e.id} nombre={e.nombre} tipo={e.tipo} leads={filtrados.filter((l) => l.etapa === e.id)} />
                ))}
              </div>
              <DragOverlay dropAnimation={{ duration: 260, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }}>
                {arrastrado ? (
                  <motion.div initial={{ rotate: 0, scale: 1 }} animate={{ rotate: -2.5, scale: 1.03 }} transition={{ type: "spring", stiffness: 300, damping: 22 }}>
                    <Tarjeta className="p-3.5 w-[256px] !bg-[#21174a] shadow-[0_30px_60px_-20px_rgba(155,43,255,.7)]">
                      <ContenidoTarjeta lead={arrastrado} />
                    </Tarjeta>
                  </motion.div>
                ) : null}
              </DragOverlay>
            </DndContext>
          ) : (
            <Lista leads={filtrados} />
          )}
        </LayoutGroup>
      )}
    </Modulo>
  );
}
