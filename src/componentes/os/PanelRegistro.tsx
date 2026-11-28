"use client";
import * as D from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, Database, FileText, Trash2, Upload, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { config, esquema, TABLAS, type Tabla } from "@/config";
import { useCRM } from "@/cliente/store";
import { eliminar, guardar, pedir } from "@/cliente/api";
import { nombreRegistro } from "@/cliente/util";
import { estadoPago } from "@/lib/metricas";
import { formatearFecha } from "@/lib/fechas";
import { dinero } from "@/lib/formato";
import type { Adjunto, Pago, RegistroBase } from "@/tipos";
import { ControlCampo, mostrarValor } from "./ControlCampo";
import { resorteDetalle } from "../ui/movimiento";
import { toast } from "sonner";

function useEsMovil() {
  const [m, setM] = useState(false);
  useEffect(() => {
    const q = window.matchMedia("(max-width: 767px)");
    const f = () => setM(q.matches);
    f();
    q.addEventListener("change", f);
    return () => q.removeEventListener("change", f);
  }, []);
  return m;
}

/** Registros de otras tablas que apuntan a este. */
function useRelacionados(tabla: Tabla, id: string) {
  const registros = useCRM((s) => s.registros);
  return useMemo(() => {
    const salida: { tabla: Tabla; campo: string; lista: RegistroBase[] }[] = [];
    for (const t of TABLAS) {
      for (const c of esquema[t].campos) {
        if (c.tipo !== "vinculo" || c.vinculo !== tabla) continue;
        const lista = (registros[t] as RegistroBase[]).filter((r) => r[c.clave] === id);
        if (lista.length) salida.push({ tabla: t, campo: c.etiqueta, lista });
      }
    }
    return salida;
  }, [registros, tabla, id]);
}

function LineaCuotas({ clienteId }: { clienteId: string }) {
  const ventas = useCRM((s) => s.registros.ventas);
  const pagos = useCRM((s) => s.registros.pagos);
  const abrirDialogo = useCRM((s) => s.abrirDialogo);
  const propias = useMemo(() => {
    const ids = new Set(ventas.filter((v) => v.clienteId === clienteId).map((v) => v.id));
    return pagos.filter((p) => p.ventaId && ids.has(p.ventaId)).sort((a, b) => a.vencimiento.localeCompare(b.vencimiento));
  }, [ventas, pagos, clienteId]);
  if (!propias.length) return null;
  return (
    <section className="mt-6">
      <h3 className="etiqueta mb-3">{config.entidades.pagos.plural}</h3>
      <ol className="relative border-l border-white/10 ml-2">
        {propias.map((p: Pago) => {
          const e = estadoPago(p);
          return (
            <li key={p.id} className="ml-4 pb-3 last:pb-0">
              <span className={clsx("absolute -left-[5px] mt-1.5 size-2.5 rounded-full border-2 border-[#1a1238]", e === "Pagado" ? "bg-bien" : e === "Vencido" ? "bg-alerta" : "bg-lila/60")} />
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[13px]">{p.concepto}</p>
                  <p className="text-[12px] text-texto-3">
                    {e === "Pagado" && p.fechaPago ? `Pagada el ${formatearFecha(p.fechaPago)}` : `Vence el ${formatearFecha(p.vencimiento)}`}
                    {e === "Vencido" && <span className="text-alerta"> · vencida</span>}
                  </p>
                </div>
                <span className="num text-[13px] text-numero">{dinero(p.monto)}</span>
                {e !== "Pagado" && (
                  <button className="boton !min-h-8 !h-8 !px-2.5 text-[12px]" onClick={() => abrirDialogo({ tipo: "pago", pagoId: p.id })}>
                    Registrar pago
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function ZonaAdjuntos({ tabla, id }: { tabla: Tabla; id: string }) {
  const [lista, setLista] = useState<Adjunto[]>([]);
  const [arrastrando, setArrastrando] = useState(false);
  const [subiendo, setSubiendo] = useState(false);
  const cargar = useCallback(() => {
    pedir<Adjunto[]>(`/api/adjuntos?tabla=${tabla}&id=${id}`).then(setLista).catch(() => setLista([]));
  }, [tabla, id]);
  useEffect(cargar, [cargar]);

  const subir = async (f: File) => {
    setSubiendo(true);
    const fd = new FormData();
    fd.set("tabla", tabla);
    fd.set("id", id);
    fd.set("archivo", f);
    try {
      const r = await fetch("/api/adjuntos", { method: "POST", body: fd });
      const j = (await r.json()) as { ok: boolean; error?: string };
      if (!j.ok) throw new Error(j.error);
      toast.success("Archivo guardado", { description: f.name });
      cargar();
    } catch (e) {
      toast.error("No se pudo subir el archivo", { description: (e as Error).message });
    } finally {
      setSubiendo(false);
    }
  };

  return (
    <section className="mt-6">
      <h3 className="etiqueta mb-3">Contrato y archivos</h3>
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setArrastrando(true);
        }}
        onDragLeave={() => setArrastrando(false)}
        onDrop={(e) => {
          e.preventDefault();
          setArrastrando(false);
          const f = e.dataTransfer.files[0];
          if (f) void subir(f);
        }}
        className={clsx(
          "flex flex-col items-center justify-center gap-2 h-28 rounded-[14px] border border-dashed cursor-pointer transition-colors text-[13px]",
          arrastrando ? "border-turquesa bg-turquesa/[0.06] text-texto" : "border-lila/30 text-texto-2 hover:border-lila/60",
        )}
      >
        <Upload size={18} />
        {subiendo ? "Subiendo..." : "Arrastrá un PDF o hacé clic para elegirlo (hasta 4 MB)"}
        <input type="file" accept="application/pdf,image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => e.target.files?.[0] && void subir(e.target.files[0])} />
      </label>
      {lista.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1.5">
          {lista.map((a) => (
            <li key={a.id} className="flex items-center gap-2.5 h-11 px-3 rounded-[12px] bg-white/[0.04]">
              <FileText size={16} className="text-lila shrink-0" />
              <a href={`/api/adjuntos/${a.id}`} target="_blank" rel="noreferrer" className="flex-1 truncate text-[13px] hover:underline">
                {a.nombre}
              </a>
              <span className="text-[11px] text-texto-3 num">{Math.ceil(a.tamano / 1024)} KB</span>
              <button
                aria-label={`Eliminar ${a.nombre}`}
                className="boton boton-fantasma !min-h-8 !px-2"
                onClick={async () => {
                  await pedir(`/api/adjuntos/${a.id}`, { method: "DELETE" }).catch(() => null);
                  cargar();
                }}
              >
                <X size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Contenido({ tabla, id }: { tabla: Tabla; id: string }) {
  const def = esquema[tabla];
  const registro = useCRM((s) => (s.registros[tabla] as RegistroBase[]).find((r) => r.id === id));
  const pila = useCRM((s) => s.panel);
  const abrirPanel = useCRM((s) => s.abrirPanel);
  const volver = useCRM((s) => s.volverPanel);
  const cerrar = useCRM((s) => s.cerrarPanel);
  const abrirDialogo = useCRM((s) => s.abrirDialogo);
  const relacionados = useRelacionados(tabla, id);
  const [confirmar, setConfirmar] = useState(false);

  if (!registro) {
    return (
      <div className="p-6">
        <p className="text-texto-2 text-[14px]">Este registro ya no existe. Puede que alguien lo haya eliminado.</p>
        <button className="boton mt-4" onClick={cerrar}>
          Cerrar
        </button>
      </div>
    );
  }
  const principal = def.campos.find((c) => c.clave === def.campoPrincipal)!;
  const campos = def.campos.filter((c) => c.clave !== def.campoPrincipal && !["creado", "actualizado"].includes(c.clave));
  const etapaGanada = config.pipeline.etapas.find((e) => e.tipo === "ganada")!.id;

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-1 px-4 pt-4">
        {pila.length > 1 && (
          <button onClick={volver} className="boton boton-fantasma !min-h-10 !px-2.5 text-[13px]" aria-label="Volver al registro anterior">
            <ArrowLeft size={16} /> Volver
          </button>
        )}
        <span className="chip ml-1">{def.singular}</span>
        <D.Close className="boton boton-fantasma !min-h-10 !px-2.5 ml-auto" aria-label="Cerrar panel">
          <X size={18} />
        </D.Close>
      </div>
      <div className="px-6 pt-3 pb-2">
        <D.Title asChild>
          <input
            key={id}
            defaultValue={String(registro[principal.clave] ?? "")}
            onBlur={(e) => e.target.value.trim() && e.target.value !== registro[principal.clave] && void guardar(tabla, id, { [principal.clave]: e.target.value.trim() })}
            onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
            aria-label={principal.etiqueta}
            className="w-full bg-transparent text-[24px] font-semibold tracking-[-0.03em] outline-none rounded-[8px] focus-visible:outline-2 focus-visible:outline-turquesa"
          />
        </D.Title>
        <D.Description className="text-[12px] text-texto-3 mt-1">
          Creado el {formatearFecha(registro.creado, { day: "numeric", month: "long", year: "numeric" })}
        </D.Description>
        {tabla === "leads" && registro.etapa !== etapaGanada && (
          <div className="flex flex-wrap gap-2 mt-4">
            <button className="boton boton-primario !min-h-10 text-[13px]" onClick={() => abrirDialogo({ tipo: "convertir", leadId: id })}>
              Convertir en {config.entidades.clientes.singular.toLowerCase()}
            </button>
            <button className="boton !min-h-10 text-[13px]" onClick={() => abrirDialogo({ tipo: "agendar", leadId: id })}>
              Agendar {config.entidades.citas.singular.toLowerCase()}
            </button>
          </div>
        )}
        {tabla === "citas" && registro.estado === "Agendada" && (
          <div className="flex flex-wrap gap-2 mt-4">
            <button className="boton boton-primario !min-h-10 text-[13px]" onClick={() => abrirDialogo({ tipo: "cerrarCita", citaId: id, estado: "Realizada" })}>
              Marcar como realizada
            </button>
            <button className="boton !min-h-10 text-[13px]" onClick={() => abrirDialogo({ tipo: "cerrarCita", citaId: id, estado: "No asistió" })}>
              No asistió
            </button>
          </div>
        )}
        {tabla === "clientes" && (
          <div className="flex flex-wrap gap-2 mt-4">
            <button className="boton !min-h-10 text-[13px]" onClick={() => abrirDialogo({ tipo: "venta", clienteId: id })}>
              {config.entidades.ventas.genero === "f" ? "Nueva" : "Nuevo"} {config.entidades.ventas.singular.toLowerCase()}
            </button>
            <button className="boton !min-h-10 text-[13px]" onClick={() => abrirDialogo({ tipo: "agendar", clienteId: id })}>
              Agendar {config.entidades.citas.singular.toLowerCase()}
            </button>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto scroll-fino px-6 pb-6">
        <dl className="grid gap-4 mt-2">
          {campos.map((c) => (
            <div key={c.clave} className="grid gap-1.5">
              <dt className="etiqueta flex items-center gap-2">
                <label htmlFor={`campo-${c.clave}`}>{c.etiqueta}</label>
                {c.tipo === "vinculo" && registro[c.clave] ? (
                  <button className="chip !h-6 hover:!bg-violeta/40" onClick={() => abrirPanel(c.vinculo!, registro[c.clave] as string, true)}>
                    {mostrarValor(c, registro[c.clave])}
                  </button>
                ) : null}
              </dt>
              <dd>
                <ControlCampo id={`campo-${c.clave}`} campo={c} valor={registro[c.clave]} onGuardar={(v) => void guardar(tabla, id, { [c.clave]: v })} />
                {c.ayuda ? <p className="text-[12px] text-texto-3 mt-1">{c.ayuda}</p> : null}
              </dd>
            </div>
          ))}
        </dl>

        {tabla === "clientes" && <LineaCuotas clienteId={id} />}
        {tabla === "clientes" && <ZonaAdjuntos tabla={tabla} id={id} />}

        {relacionados.map((g) => (
          <section key={`${g.tabla}-${g.campo}`} className="mt-6">
            <h3 className="etiqueta mb-2">
              {esquema[g.tabla].plural} <span className="text-texto-3">({g.lista.length})</span>
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {g.lista.slice(0, 24).map((r) => (
                <button key={r.id} className="chip !h-8 hover:!bg-violeta/40" onClick={() => abrirPanel(g.tabla, r.id, true)}>
                  {nombreRegistro(g.tabla, r)}
                  {g.tabla === "citas" && r.inicio ? <span className="text-texto-3">{formatearFecha(String(r.inicio))}</span> : null}
                </button>
              ))}
            </div>
          </section>
        ))}

        <div className="mt-8 pt-5 border-t border-white/[0.07] flex flex-wrap items-center gap-2">
          <Link href={`/base?tabla=${tabla}&id=${id}`} onClick={cerrar} className="boton boton-fantasma text-[13px] text-texto-2">
            <Database size={15} /> Ver en Base
          </Link>
          {confirmar ? (
            <div className="ml-auto flex items-center gap-2">
              <span className="text-[13px] text-texto-2">¿Eliminar definitivamente?</span>
              <button className="boton text-[13px]" onClick={() => setConfirmar(false)}>
                Cancelar
              </button>
              <button
                className="boton boton-peligro text-[13px]"
                onClick={async () => {
                  cerrar();
                  await eliminar(tabla, id);
                }}
              >
                Eliminar
              </button>
            </div>
          ) : (
            <button className="boton boton-fantasma text-[13px] text-alerta ml-auto" onClick={() => setConfirmar(true)}>
              <Trash2 size={15} /> Eliminar
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Panel lateral (hoja inferior en el celular) para ver y editar cualquier registro.
 * Se expande desde la tarjeta con layoutId y vuelve a ella al cerrar.
 */
export function PanelRegistro() {
  const pila = useCRM((s) => s.panel);
  const cerrar = useCRM((s) => s.cerrarPanel);
  const movil = useEsMovil();
  const actual = pila[pila.length - 1];
  const base = pila[0];
  // Si la tarjeta de origen está en pantalla, el panel se expande desde ella (layoutId) sin fundido.
  const desdeTarjeta = typeof document !== "undefined" && base ? Boolean(document.querySelector(`[data-reg="${base.tabla}-${base.id}"]`)) : false;

  return (
    <D.Root open={Boolean(actual)} onOpenChange={(v) => !v && cerrar()}>
      <AnimatePresence>
        {actual && (
          <D.Portal forceMount>
            <D.Overlay asChild forceMount>
              <motion.div className="fixed inset-0 z-40 bg-[#07040e]/45" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.18 } }} />
            </D.Overlay>
            <D.Content asChild forceMount>
              <motion.aside
                layoutId={pila.length === 1 ? `reg-${base.tabla}-${base.id}` : undefined}
                transition={resorteDetalle}
                initial={desdeTarjeta && !movil ? false : movil ? { y: "100%" } : { opacity: 0, x: 40 }}
                animate={movil ? { y: 0 } : { opacity: 1, x: 0 }}
                exit={movil ? { y: "100%", transition: { duration: 0.22 } } : { opacity: 0, x: 24, transition: { duration: 0.2 } }}
                drag={movil ? "y" : false}
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={{ top: 0, bottom: 0.6 }}
                onDragEnd={(_, i) => i.offset.y > 120 && cerrar()}
                style={{ borderRadius: movil ? "24px 24px 0 0" : 24 }}
                className={clsx(
                  "flotante fixed z-50 overflow-hidden",
                  movil ? "inset-x-0 bottom-0 h-[88dvh]" : "right-4 top-4 bottom-4 w-[min(460px,calc(100vw-32px))]",
                )}
              >
                {movil && <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-white/25" aria-hidden />}
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.div
                    key={`${actual.tabla}-${actual.id}`}
                    className="h-full"
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0, transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] } }}
                    exit={{ opacity: 0, x: -10, transition: { duration: 0.15 } }}
                  >
                    <Contenido tabla={actual.tabla} id={actual.id} />
                  </motion.div>
                </AnimatePresence>
              </motion.aside>
            </D.Content>
          </D.Portal>
        )}
      </AnimatePresence>
    </D.Root>
  );
}
