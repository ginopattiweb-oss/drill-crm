"use client";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { scaleLinear } from "d3-scale";
import clsx from "clsx";
import { config } from "@/config";
import { useCRM } from "@/cliente/store";
import { porId } from "@/cliente/util";
import { estadoPago, serieMensual } from "@/lib/metricas";
import { diasEntre, formatearFecha, hoyISO, sumarDias } from "@/lib/fechas";
import { capitalizar, dinero, nuevo } from "@/lib/formato";
import { Tarjeta } from "../ui/Tarjeta";
import { Segmentado } from "../ui/Segmentado";
import { Vacio } from "../ui/Vacio";
import { Entra, Modulo } from "./Modulo";
import { curva } from "../ui/movimiento";

function GraficoMeses() {
  const registros = useCRM((s) => s.registros);
  const serie = useMemo(() => serieMensual(registros, 6), [registros]);
  const [activo, setActivo] = useState<number | null>(null);
  const max = Math.max(1, ...serie.map((s) => s.cobrado + s.proyectado));
  const y = scaleLinear().domain([0, max]).range([0, 100]);
  return (
    <div>
      <div className="flex items-center gap-4 mb-5 text-[12px] text-texto-2">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-[3px] bg-gradient-to-t from-violeta to-lila" /> Cobrado
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-[3px] border border-dashed border-lila/70" /> Proyectado
        </span>
      </div>
      <div className="grid grid-cols-6 gap-3 sm:gap-5 h-56 items-end">
        {serie.map((s, i) => (
          <div
            key={s.mes}
            className="relative flex flex-col items-center gap-2 h-full justify-end"
            onPointerEnter={() => setActivo(i)}
            onPointerLeave={() => setActivo(null)}
            tabIndex={0}
            onFocus={() => setActivo(i)}
            onBlur={() => setActivo(null)}
            aria-label={`${s.mes}: cobrado ${dinero(s.cobrado)}, proyectado ${dinero(s.proyectado)}`}
          >
            <span className={clsx("num text-[11.5px] transition-opacity", activo === i ? "opacity-100 text-white" : "opacity-0 sm:opacity-60 text-texto-2")}>{dinero(s.cobrado + s.proyectado)}</span>
            <div className="relative w-full max-w-[56px] flex-1 flex flex-col justify-end">
              <motion.div
                className="w-full rounded-t-[8px] border border-dashed border-lila/50 border-b-0 bg-lila/[0.06] origin-bottom"
                style={{ height: `${y(s.proyectado)}%` }}
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ delay: 0.3 + i * 0.06, duration: 0.8, ease: curva }}
              />
              <motion.div
                className={clsx("w-full bg-gradient-to-t from-violeta to-lila origin-bottom", s.proyectado ? "" : "rounded-t-[8px]", "rounded-b-[4px]")}
                style={{ height: `${y(s.cobrado)}%`, boxShadow: activo === i ? "0 0 24px -4px rgba(201,168,255,.8)" : undefined }}
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ delay: 0.2 + i * 0.06, duration: 0.8, ease: curva }}
              />
            </div>
            <span className="text-[11.5px] text-texto-3">{capitalizar(formatearFecha(`${s.mes}-01`, { month: "short" }).replace(".", ""))}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Calendario30() {
  const pagos = useCRM((s) => s.registros.pagos);
  const hoy = hoyISO();
  const dias = Array.from({ length: 30 }, (_, i) => sumarDias(hoy, i));
  const porDia = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of pagos) if (p.estado !== "Pagado" && p.vencimiento >= hoy) m.set(p.vencimiento, (m.get(p.vencimiento) ?? 0) + p.monto);
    return m;
  }, [pagos, hoy]);
  const max = Math.max(1, ...porDia.values());
  return (
    <div className="grid grid-cols-6 sm:grid-cols-10 gap-1.5">
      {dias.map((d, i) => {
        const v = porDia.get(d) ?? 0;
        return (
          <motion.div
            key={d}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1, transition: { delay: 0.2 + i * 0.012, duration: 0.3 } }}
            className={clsx("relative aspect-square rounded-[9px] p-1.5 border text-[10.5px]", v ? "border-lila/40" : "border-white/[0.05]", d === hoy && "ring-1 ring-turquesa/60")}
            style={{ background: v ? `rgba(137,67,227,${0.15 + (v / max) * 0.55})` : "rgba(255,255,255,.02)" }}
            title={v ? `${formatearFecha(d)}: ${dinero(v)}` : formatearFecha(d)}
          >
            <span className="num text-texto-2">{Number(d.slice(8))}</span>
            {v > 0 && <span className="absolute bottom-1 left-1.5 right-1 num text-[9.5px] text-white truncate hidden sm:block">{dinero(v).replace(config.region.moneda.simbolo + " ", "")}</span>}
          </motion.div>
        );
      })}
    </div>
  );
}

export function Finanzas() {
  const registros = useCRM((s) => s.registros);
  const abrirDialogo = useCRM((s) => s.abrirDialogo);
  const abrirPanel = useCRM((s) => s.abrirPanel);
  const [tabla, setTabla] = useState<"vencidas" | "ventas">("vencidas");
  const hoy = hoyISO();
  const ventas = porId(registros.ventas);
  const clientes = porId(registros.clientes);
  const equipo = porId(registros.equipo);
  const vencidas = registros.pagos.filter((p) => estadoPago(p, hoy) === "Vencido").sort((a, b) => a.vencimiento.localeCompare(b.vencimiento));
  const totalVencido = vencidas.reduce((a, p) => a + p.monto, 0);
  const proximos30 = registros.pagos.filter((p) => p.estado !== "Pagado" && p.vencimiento >= hoy && p.vencimiento <= sumarDias(hoy, 30)).reduce((a, p) => a + p.monto, 0);
  const e = config.entidades;

  return (
    <Modulo
      titulo="Finanzas"
      subtitulo={`${dinero(proximos30)} por cobrar en los próximos 30 días${vencidas.length ? ` y ${dinero(totalVencido)} vencidos` : ""}.`}
      acciones={
        <>
          <button className="boton" onClick={() => abrirDialogo({ tipo: "pago" })}>
            Registrar pago
          </button>
          <button className="boton boton-primario" onClick={() => abrirDialogo({ tipo: "venta" })}>
            <Plus size={16} /> {nuevo(e.ventas.genero, e.ventas.singular)}
          </button>
        </>
      }
    >
      <div className="grid gap-4 md:gap-5 lg:grid-cols-[1.3fr_1fr]">
        <Entra i={1}>
          <Tarjeta className="p-5 md:p-6 h-full">
            <h2 className="text-[15px] font-medium mb-1">Ingresos de los últimos 6 meses</h2>
            <GraficoMeses />
          </Tarjeta>
        </Entra>
        <Entra i={2}>
          <Tarjeta className="p-5 md:p-6 h-full">
            <h2 className="text-[15px] font-medium mb-1">Próximos 30 días</h2>
            <p className="etiqueta mb-4">{e.pagos.plural} por vencer, con intensidad según el monto.</p>
            <Calendario30 />
          </Tarjeta>
        </Entra>
      </div>

      <Entra i={3} className="mt-4 md:mt-5">
        <Tarjeta estado={tabla === "vencidas" && vencidas.length ? "alerta" : "normal"} className="p-2 md:p-3">
          <div className="flex items-center justify-between p-2 md:p-3">
            <Segmentado
              etiqueta="Tabla"
              valor={tabla}
              onCambio={setTabla}
              opciones={[
                { valor: "vencidas", texto: `Vencidas (${vencidas.length})` },
                { valor: "ventas", texto: e.ventas.plural },
              ]}
            />
          </div>
          <div className="overflow-x-auto scroll-fino">
            {tabla === "vencidas" ? (
              vencidas.length === 0 ? (
                <Vacio titulo="No hay pagos vencidos" texto="La cobranza está al día." />
              ) : (
                <table className="w-full text-[13.5px] min-w-[640px]">
                  <thead>
                    <tr className="text-left text-texto-3 text-[12px]">
                      <th className="font-normal px-3 py-2">{e.clientes.singular}</th>
                      <th className="font-normal px-3 py-2">Concepto</th>
                      <th className="font-normal px-3 py-2">Venció</th>
                      <th className="font-normal px-3 py-2 text-right">Monto</th>
                      <th className="px-3 py-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {vencidas.map((p) => {
                      const v = p.ventaId ? ventas.get(p.ventaId) : undefined;
                      const c = v?.clienteId ? clientes.get(v.clienteId) : undefined;
                      return (
                        <tr key={p.id} className="border-t border-white/[0.05]">
                          <td className="px-3 py-2.5">
                            <button className="hover:underline text-left" onClick={() => c && abrirPanel("clientes", c.id)}>
                              {c?.nombre ?? "Sin asignar"}
                            </button>
                          </td>
                          <td className="px-3 py-2.5 text-texto-2">
                            {v?.concepto} · {p.concepto}
                          </td>
                          <td className="px-3 py-2.5 text-alerta num">hace {diasEntre(p.vencimiento, hoy)} días</td>
                          <td className="px-3 py-2.5 text-right num text-numero">{dinero(p.monto)}</td>
                          <td className="px-3 py-2.5 text-right">
                            <button className="boton !min-h-9 !h-9 !px-3 text-[12px]" onClick={() => abrirDialogo({ tipo: "pago", pagoId: p.id })}>
                              Registrar pago
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )
            ) : (
              <table className="w-full text-[13.5px] min-w-[720px]">
                <thead>
                  <tr className="text-left text-texto-3 text-[12px]">
                    <th className="font-normal px-3 py-2">Fecha</th>
                    <th className="font-normal px-3 py-2">{e.clientes.singular}</th>
                    <th className="font-normal px-3 py-2">Concepto</th>
                    <th className="font-normal px-3 py-2">{config.roles.cierre}</th>
                    <th className="font-normal px-3 py-2">Estado</th>
                    <th className="font-normal px-3 py-2 text-right">Cobrado</th>
                    <th className="font-normal px-3 py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {[...registros.ventas]
                    .sort((a, b) => b.fecha.localeCompare(a.fecha))
                    .map((v) => {
                      const cobrado = registros.pagos.filter((p) => p.ventaId === v.id && p.estado === "Pagado").reduce((a, p) => a + p.monto, 0);
                      return (
                        <tr key={v.id} className="border-t border-white/[0.05] hover:bg-white/[0.03] cursor-pointer" onClick={() => abrirPanel("ventas", v.id)}>
                          <td className="px-3 py-2.5 num text-texto-2">{formatearFecha(v.fecha)}</td>
                          <td className="px-3 py-2.5">{(v.clienteId && clientes.get(v.clienteId)?.nombre) || ""}</td>
                          <td className="px-3 py-2.5 text-texto-2">
                            <button className="text-left" onClick={(x) => (x.stopPropagation(), abrirPanel("ventas", v.id))}>
                              {v.concepto}
                            </button>
                          </td>
                          <td className="px-3 py-2.5 text-texto-2">{(v.responsableId && equipo.get(v.responsableId)?.nombre) || ""}</td>
                          <td className="px-3 py-2.5">
                            <span className={clsx("chip", v.estado === "Pagada" && "!text-bien !border-bien/30")}>{v.estado}</span>
                          </td>
                          <td className="px-3 py-2.5 text-right num text-texto-2">{dinero(cobrado)}</td>
                          <td className="px-3 py-2.5 text-right num text-numero">{dinero(v.monto)}</td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            )}
          </div>
        </Tarjeta>
      </Entra>
    </Modulo>
  );
}
