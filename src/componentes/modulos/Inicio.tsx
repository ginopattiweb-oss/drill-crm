"use client";
import { motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { config } from "@/config";
import { useCRM } from "@/cliente/store";
import { porId } from "@/cliente/util";
import { embudo, rankingCierre, resumenInicio } from "@/lib/metricas";
import { formatearFecha, formatearHora, horaLocal, hoyISO, diasEntre } from "@/lib/fechas";
import { capitalizar, dinero, iniciales, plural } from "@/lib/formato";
import { Tarjeta } from "../ui/Tarjeta";
import { Numero } from "../ui/Numero";
import { MiniGrafico } from "../graficos/MiniGrafico";
import { Embudo } from "../graficos/Embudo";
import { Vacio } from "../ui/Vacio";
import { Entra, Modulo } from "./Modulo";
import { resorteIndicador } from "../ui/movimiento";

function saludo() {
  const h = horaLocal(new Date().toISOString());
  return h < 12 ? "Buen día" : h < 20 ? "Buenas tardes" : "Buenas noches";
}

function AgendaHoy() {
  const registros = useCRM((s) => s.registros);
  const abrirPanel = useCRM((s) => s.abrirPanel);
  const abrirDialogo = useCRM((s) => s.abrirDialogo);
  const { citasHoy } = useMemo(() => resumenInicio(registros), [registros]);
  const equipo = useMemo(() => porId(registros.equipo), [registros.equipo]);
  const [ahora, setAhora] = useState(() => horaLocal(new Date().toISOString()));
  useEffect(() => {
    const i = setInterval(() => setAhora(horaLocal(new Date().toISOString())), 30_000);
    return () => clearInterval(i);
  }, []);
  const ini = config.citas.horaInicio;
  const fin = config.citas.horaFin;
  const pct = (h: number) => ((h - ini) / (fin - ini)) * 100;
  const horas = Array.from({ length: fin - ini + 1 }, (_, i) => ini + i);
  // Filas para que las citas no se pisen
  const filas: { id: string; fila: number }[] = [];
  const finDeFila: number[] = [];
  for (const c of citasHoy) {
    const h = horaLocal(c.inicio);
    let f = finDeFila.findIndex((x) => x <= h);
    if (f === -1) f = finDeFila.length;
    finDeFila[f] = h + Math.max(c.duracionMin, 60) / 60;
    filas.push({ id: c.id, fila: f });
  }
  const nFilas = Math.max(1, finDeFila.length);

  return (
    <Tarjeta className="p-5 md:p-6">
      <div className="flex items-baseline justify-between mb-5">
        <h2 className="text-[15px] font-medium">Agenda de hoy</h2>
        <span className="etiqueta">{plural(citasHoy.length, config.entidades.citas.singular, config.entidades.citas.plural)}</span>
      </div>
      {citasHoy.length === 0 ? (
        <Vacio
          titulo={`No hay ${config.entidades.citas.plural.toLowerCase()} para hoy`}
          texto="Un buen momento para hacer seguimiento a los contactos que esperan respuesta."
          accion={
            <button className="boton" onClick={() => abrirDialogo({ tipo: "agendar" })}>
              Agendar {config.entidades.citas.singular.toLowerCase()}
            </button>
          }
        />
      ) : (
        <div className="overflow-x-auto scroll-fino -mx-1 px-1">
          <div className="relative min-w-[640px]" style={{ height: nFilas * 64 + 30 }}>
            {horas.map((h) => (
              <div key={h} className="absolute top-0 bottom-0 border-l border-white/[0.06]" style={{ left: `${pct(h)}%` }}>
                <span className="absolute bottom-0 -translate-x-1/2 text-[11px] text-texto-3 num">{String(h).padStart(2, "0")}</span>
              </div>
            ))}
            {citasHoy.map((c, i) => {
              const h = horaLocal(c.inicio);
              const fila = filas.find((f) => f.id === c.id)?.fila ?? 0;
              const ancho = Math.max(10, pct(h + c.duracionMin / 60) - pct(h));
              const r = c.responsableId ? equipo.get(c.responsableId) : undefined;
              const pasada = h + c.duracionMin / 60 < ahora;
              return (
                <motion.button
                  key={c.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0, transition: { delay: 0.3 + i * 0.06, duration: 0.5, ease: [0.22, 1, 0.36, 1] } }}
                  onClick={() => abrirPanel("citas", c.id)}
                  className={`absolute h-[54px] rounded-[12px] px-3 text-left border overflow-hidden transition-colors ${
                    c.estado === "Realizada" ? "bg-bien/[0.08] border-bien/25" : c.estado === "No asistió" ? "bg-alerta/[0.08] border-alerta/25" : pasada ? "bg-white/[0.04] border-white/10" : "bg-violeta/25 border-lila/35 hover:bg-violeta/35"
                  }`}
                  style={{ left: `${pct(h)}%`, width: `${ancho}%`, top: fila * 64 }}
                >
                  <p className="text-[12.5px] font-medium truncate">{c.titulo}</p>
                  <p className="text-[11.5px] text-texto-2 truncate num">
                    {formatearHora(c.inicio)}
                    {r ? ` · ${r.nombre}` : ""}
                  </p>
                </motion.button>
              );
            })}
            {ahora >= ini && ahora <= fin && (
              <div className="absolute top-0 bottom-5 w-px bg-turquesa shadow-[0_0_12px_rgba(45,226,200,.8)] transition-[left] duration-1000" style={{ left: `${pct(ahora)}%` }} aria-label="Ahora">
                <span className="absolute -top-1 -left-[3.5px] size-2 rounded-full bg-turquesa" />
              </div>
            )}
          </div>
        </div>
      )}
    </Tarjeta>
  );
}

function Ranking() {
  const registros = useCRM((s) => s.registros);
  const ranking = useMemo(() => rankingCierre(registros), [registros]);
  const max = Math.max(1, ...ranking.map((r) => r.ingresos));
  return (
    <Tarjeta className="p-5 md:p-6 h-full">
      <div className="flex items-baseline justify-between mb-5">
        <h2 className="text-[15px] font-medium">Ranking de {config.roles.cierre.toLowerCase()}s del mes</h2>
      </div>
      {ranking.length === 0 ? (
        <Vacio titulo="Todavía no hay equipo de cierre" texto={`Sumá integrantes con el rol ${config.roles.cierre} para ver su desempeño.`} />
      ) : (
        <ol className="grid gap-3.5">
          {ranking.map((r, i) => (
            <motion.li key={r.miembro.id} layout transition={resorteIndicador} className="grid grid-cols-[28px_1fr_auto] items-center gap-3">
              <span className="size-7 rounded-full bg-white/[0.07] border border-lila/20 grid place-items-center text-[11px] font-semibold">{iniciales(r.miembro.nombre)}</span>
              <div className="min-w-0">
                <div className="flex justify-between text-[13px] mb-1.5">
                  <span className="truncate">{r.miembro.nombre}</span>
                  <span className="text-texto-3 num ml-2">{plural(r.cierres, "cierre", "cierres")}</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                  <motion.div
                    className="h-full rounded-full bg-gradient-to-r from-violeta to-magenta origin-left"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: r.ingresos / max }}
                    transition={{ delay: 0.4 + i * 0.08, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                  />
                </div>
              </div>
              <span className="num text-[14px] text-numero w-24 text-right">{dinero(r.ingresos)}</span>
            </motion.li>
          ))}
        </ol>
      )}
    </Tarjeta>
  );
}

function Vencidas() {
  const registros = useCRM((s) => s.registros);
  const abrirDialogo = useCRM((s) => s.abrirDialogo);
  const abrirPanel = useCRM((s) => s.abrirPanel);
  const { vencidos, montoVencido } = useMemo(() => resumenInicio(registros), [registros]);
  const ventas = useMemo(() => porId(registros.ventas), [registros.ventas]);
  const clientes = useMemo(() => porId(registros.clientes), [registros.clientes]);
  const hoy = hoyISO();
  return (
    <Tarjeta estado={vencidos.length ? "alerta" : "normal"} className="p-5 md:p-6 h-full">
      <div className="flex items-baseline justify-between mb-4">
        <h2 className="text-[15px] font-medium">{config.entidades.pagos.plural} vencidas</h2>
        {vencidos.length > 0 && <span className="num text-[14px] text-alerta">{dinero(montoVencido)}</span>}
      </div>
      {vencidos.length === 0 ? (
        <Vacio titulo="Cobranza al día" texto="No hay pagos vencidos. Cuando aparezca uno, lo vas a ver acá primero." />
      ) : (
        <ul className="grid gap-1">
          {vencidos.slice(0, 5).map((p) => {
            const v = p.ventaId ? ventas.get(p.ventaId) : undefined;
            const c = v?.clienteId ? clientes.get(v.clienteId) : undefined;
            return (
              <li key={p.id} className="flex items-center gap-3 min-h-12 -mx-2 px-2 rounded-[12px] hover:bg-white/[0.04]">
                <button className="min-w-0 flex-1 text-left" onClick={() => c && abrirPanel("clientes", c.id)}>
                  <p className="text-[13.5px] truncate">{c?.nombre ?? v?.concepto}</p>
                  <p className="text-[12px] text-texto-3">
                    {p.concepto} · hace {diasEntre(p.vencimiento, hoy)} días
                  </p>
                </button>
                <span className="num text-[13.5px] text-numero">{dinero(p.monto)}</span>
                <button className="boton !min-h-9 !h-9 !px-3 text-[12px]" onClick={() => abrirDialogo({ tipo: "pago", pagoId: p.id })}>
                  Registrar pago
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Tarjeta>
  );
}

export function Inicio() {
  const registros = useCRM((s) => s.registros);
  const r = useMemo(() => resumenInicio(registros), [registros]);
  const tramos = useMemo(() => embudo(registros), [registros]);
  const hoy = hoyISO();

  const resumen = [
    r.citasPorDelante.length
      ? `Tenés ${plural(r.citasPorDelante.length, config.entidades.citas.singular, config.entidades.citas.plural)} por delante`
      : `No quedan ${config.entidades.citas.plural.toLowerCase()} por hoy`,
    r.vencidos.length ? `${plural(r.vencidos.length, config.entidades.pagos.singular + " vencida", config.entidades.pagos.plural + " vencidas")} por ${dinero(r.montoVencido)}` : "la cobranza está al día",
  ].join(" y ");

  const indicadores = [
    { etiqueta: "Cobrado este mes", valor: r.cobradoMes, moneda: true },
    { etiqueta: "Por cobrar", valor: r.porCobrar, moneda: true },
    { etiqueta: `${config.entidades.citas.plural} de hoy`, valor: r.citasHoy.length },
    { etiqueta: "Tasa de cierre del mes", valor: Math.round(r.tasaCierre), sufijo: "%" },
  ];

  return (
    <Modulo
      titulo={`${saludo()}, ${config.marca.negocio}`}
      subtitulo={
        <>
          {capitalizar(formatearFecha(hoy, { weekday: "long", day: "numeric", month: "long" }))}. {resumen}.
        </>
      }
    >
      <div className="grid gap-4 md:gap-5 lg:grid-cols-[1.25fr_1fr]">
        <Entra i={1}>
          <Tarjeta inclinable className="p-6 md:p-7 h-full">
            <p className="etiqueta">Ingresos del mes</p>
            <div className="mt-3 flex flex-wrap items-end gap-x-5 gap-y-3">
              <Numero valor={r.ingresosMes} moneda className="cifra-protagonista" retardo={0.15} />
              {r.variacion !== null && (
                <span className={`inline-flex items-center gap-1 text-[13px] mb-2 ${r.variacion >= 0 ? "text-bien" : "text-alerta"}`}>
                  {r.variacion >= 0 ? <ArrowUpRight size={15} /> : <ArrowDownRight size={15} />}
                  <span className="num">{Math.abs(Math.round(r.variacion))}%</span>
                  <span className="text-texto-3">contra el mes anterior</span>
                </span>
              )}
            </div>
            <div className="mt-6">
              <MiniGrafico datos={r.serie.map((s) => s.vendido)} alto={72} ancho={420} retardo={0.3} />
              <div className="flex justify-between mt-1.5">
                {r.serie.map((s) => (
                  <span key={s.mes} className="text-[11px] text-texto-3">
                    {capitalizar(formatearFecha(`${s.mes}-01`, { month: "short" }).replace(".", ""))}
                  </span>
                ))}
              </div>
            </div>
          </Tarjeta>
        </Entra>
        <div className="grid grid-cols-2 gap-4 md:gap-5">
          {indicadores.map((x, i) => (
            <Entra key={x.etiqueta} i={2 + i}>
              <Tarjeta inclinable className="p-5 h-full flex flex-col justify-between min-h-[132px]">
                <p className="etiqueta">{x.etiqueta}</p>
                <Numero valor={x.valor} moneda={x.moneda} sufijo={x.sufijo} className="cifra !text-[26px] md:!text-[30px] mt-4" retardo={0.2 + i * 0.08} />
              </Tarjeta>
            </Entra>
          ))}
        </div>
      </div>

      <Entra i={6} className="mt-4 md:mt-5">
        <Tarjeta className="p-5 md:p-7">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="text-[15px] font-medium">Embudo</h2>
            <span className="etiqueta hidden sm:inline">De {config.entidades.leads.plural.toLowerCase()} a cobrado</span>
          </div>
          <Embudo tramos={tramos} />
        </Tarjeta>
      </Entra>

      <Entra i={7} className="mt-4 md:mt-5">
        <AgendaHoy />
      </Entra>

      <div className="mt-4 md:mt-5 grid gap-4 md:gap-5 lg:grid-cols-2">
        <Entra i={8}>
          <Ranking />
        </Entra>
        <Entra i={9}>
          <Vencidas />
        </Entra>
      </div>
    </Modulo>
  );
}
