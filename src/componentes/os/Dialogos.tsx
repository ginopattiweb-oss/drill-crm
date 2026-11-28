"use client";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState, type FormEvent } from "react";
import { config, ESTADOS_CITA, esquema, type Tabla } from "@/config";
import { useCRM, type DialogoGlobal } from "@/cliente/store";
import { accion, crear } from "@/cliente/api";
import { hoyISO, instanteDesdeLocal, sumarDias, formatearFecha, fechaLocal, horaLocal } from "@/lib/fechas";
import { dinero, nuevo } from "@/lib/formato";
import { estadoPago } from "@/lib/metricas";
import type { Lead, RegistroBase } from "@/tipos";
import { Campo, Dialogo } from "../ui/Dialogo";
import { Segmentado } from "../ui/Segmentado";
import { ControlCampo } from "./ControlCampo";

/** Divide igual que el servidor, para la vista previa. */
function dividir(total: number, n: number) {
  const c = Math.round(total * 100);
  const b = Math.floor(c / n);
  return Array.from({ length: n }, (_, i) => (b + (i === 0 ? c - b * n : 0)) / 100);
}

function Acciones({ enviando, texto, onCancelar }: { enviando: boolean; texto: string; onCancelar: () => void }) {
  return (
    <div className="flex justify-end gap-2 mt-6">
      <button type="button" className="boton" onClick={onCancelar}>
        Cancelar
      </button>
      <button type="submit" className="boton boton-primario" disabled={enviando}>
        {enviando ? "Guardando..." : texto}
      </button>
    </div>
  );
}

function Miembros({ valor, onCambio, rol, etiqueta }: { valor: string; onCambio: (v: string) => void; rol?: string; etiqueta: string }) {
  const equipo = useCRM((s) => s.registros.equipo);
  const lista = equipo.filter((m) => m.activo && m.rol !== "admin" && (!rol || m.rol === rol));
  return (
    <Campo etiqueta={etiqueta}>
      <select className="control" value={valor} onChange={(e) => onCambio(e.target.value)}>
        <option value="">Sin asignar</option>
        {(lista.length ? lista : equipo).map((m) => (
          <option key={m.id} value={m.id}>
            {m.nombre}
          </option>
        ))}
      </select>
    </Campo>
  );
}

function DialogoNuevo({ tabla, valores, cerrar }: { tabla: Tabla; valores?: Record<string, unknown>; cerrar: () => void }) {
  const def = esquema[tabla];
  const campos = def.campos.filter((c) => !c.soloLectura && c.tipo !== "textoLargo").slice(0, 8);
  const inicial: Record<string, unknown> = { ...valores };
  if (tabla === "leads" && !inicial.etapa) inicial.etapa = config.pipeline.etapas[0].id;
  if (tabla === "equipo" && !inicial.rol) inicial.rol = "cierre";
  for (const c of campos) if (c.tipo === "casilla" && inicial[c.clave] === undefined) inicial[c.clave] = true;
  const [datos, setDatos] = useState<Record<string, unknown>>(inicial);
  const [enviando, setEnviando] = useState(false);
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    const limpio = Object.fromEntries(Object.entries(datos).filter(([, v]) => v !== "" && v !== undefined));
    if (tabla === "leads" && !limpio.ultimoContacto) limpio.ultimoContacto = hoyISO();
    const r = await crear(tabla, limpio);
    setEnviando(false);
    if (r) {
      cerrar();
      useCRM.getState().pulsar(r.id);
    }
  };
  return (
    <form onSubmit={enviar} className="grid gap-4">
      {campos.map((c, i) => (
        <Campo key={c.clave} etiqueta={c.etiqueta + (c.requerido ? "" : " (opcional)")}>
          <ControlCampo autoFocus={i === 0} campo={c} valor={(datos[c.clave] as never) ?? null} onGuardar={(v) => setDatos((d) => ({ ...d, [c.clave]: v }))} />
        </Campo>
      ))}
      <Acciones enviando={enviando} texto={`Crear ${def.singular.toLowerCase()}`} onCancelar={cerrar} />
    </form>
  );
}

function DialogoAgendar({ d, cerrar }: { d: Extract<DialogoGlobal, { tipo: "agendar" }>; cerrar: () => void }) {
  const leads = useCRM((s) => s.registros.leads);
  const clientes = useCRM((s) => s.registros.clientes);
  const leadInicial = leads.find((l) => l.id === d.leadId);
  const inicio = d.inicio ? new Date(d.inicio) : null;
  const [quien, setQuien] = useState(d.clienteId ? `c:${d.clienteId}` : d.leadId ? `l:${d.leadId}` : "");
  const [responsable, setResponsable] = useState(d.responsableId ?? leadInicial?.responsableId ?? "");
  const [fecha, setFecha] = useState(inicio ? fechaLocal(inicio) : hoyISO());
  const [hora, setHora] = useState(() => {
    if (!inicio) return "10:00";
    const h = horaLocal(inicio.toISOString());
    return `${String(Math.floor(h)).padStart(2, "0")}:${String(Math.round((h % 1) * 60)).padStart(2, "0")}`;
  });
  const [duracion, setDuracion] = useState(config.citas.duracionMinutos);
  const [link, setLink] = useState("");
  const [enviando, setEnviando] = useState(false);
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    const r = await accion<RegistroBase>(
      "agendarCita",
      {
        leadId: quien.startsWith("l:") ? quien.slice(2) : null,
        clienteId: quien.startsWith("c:") ? quien.slice(2) : null,
        responsableId: responsable || null,
        inicio: instanteDesdeLocal(fecha, hora),
        duracionMin: duracion,
        link: link || undefined,
      },
      `${config.entidades.citas.singular} ${config.entidades.citas.genero === "f" ? "agendada" : "agendado"}`,
    );
    setEnviando(false);
    if (r) cerrar();
  };
  return (
    <form onSubmit={enviar} className="grid gap-4">
      <Campo etiqueta="Con quién">
        <select className="control" value={quien} onChange={(e) => setQuien(e.target.value)} required>
          <option value="">Elegí una persona</option>
          <optgroup label={config.entidades.leads.plural}>
            {leads.map((l) => (
              <option key={l.id} value={`l:${l.id}`}>
                {l.nombre}
              </option>
            ))}
          </optgroup>
          <optgroup label={config.entidades.clientes.plural}>
            {clientes.map((c) => (
              <option key={c.id} value={`c:${c.id}`}>
                {c.nombre}
              </option>
            ))}
          </optgroup>
        </select>
      </Campo>
      <Miembros valor={responsable} onCambio={setResponsable} etiqueta="Responsable" />
      <div className="grid grid-cols-[1fr_auto_auto] gap-3">
        <Campo etiqueta="Fecha">
          <input type="date" className="control num" value={fecha} onChange={(e) => setFecha(e.target.value)} required />
        </Campo>
        <Campo etiqueta="Hora">
          <input type="time" className="control num" value={hora} onChange={(e) => setHora(e.target.value)} step={900} required />
        </Campo>
        <Campo etiqueta="Minutos">
          <input type="number" className="control num w-24" value={duracion} min={5} step={5} onChange={(e) => setDuracion(Number(e.target.value))} />
        </Campo>
      </div>
      <Campo etiqueta={config.citas.presencial ? "Lugar (opcional)" : "Link de la reunión (opcional)"}>
        <input className="control" value={link} onChange={(e) => setLink(e.target.value)} placeholder={config.citas.presencial ? "Dirección" : "https://"} />
      </Campo>
      <Acciones enviando={enviando} texto={`Agendar ${config.entidades.citas.singular.toLowerCase()}`} onCancelar={cerrar} />
    </form>
  );
}

function DialogoPago({ pagoId, cerrar }: { pagoId?: string; cerrar: () => void }) {
  const pagos = useCRM((s) => s.registros.pagos);
  const ventas = useCRM((s) => s.registros.ventas);
  const clientes = useCRM((s) => s.registros.clientes);
  const pendientes = pagos.filter((p) => p.estado !== "Pagado").sort((a, b) => a.vencimiento.localeCompare(b.vencimiento));
  const [id, setId] = useState(pagoId ?? pendientes[0]?.id ?? "");
  const [metodo, setMetodo] = useState(config.ventas.metodosPago[0]);
  const [enviando, setEnviando] = useState(false);
  const titular = (ventaId: string | null) => {
    const v = ventas.find((x) => x.id === ventaId);
    return clientes.find((c) => c.id === v?.clienteId)?.nombre ?? v?.concepto ?? "";
  };
  const pago = pagos.find((p) => p.id === id);
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    const r = await accion("registrarPago", { pagoId: id, metodo }, "Pago registrado");
    setEnviando(false);
    if (r) {
      cerrar();
      useCRM.getState().pulsar(id);
    }
  };
  if (!pendientes.length && !pago) return <p className="text-[14px] text-texto-2">No hay pagos pendientes. Todo está al día.</p>;
  return (
    <form onSubmit={enviar} className="grid gap-4">
      <Campo etiqueta={config.entidades.pagos.singular}>
        <select className="control" value={id} onChange={(e) => setId(e.target.value)}>
          {pendientes.map((p) => (
            <option key={p.id} value={p.id}>
              {titular(p.ventaId)}: {p.concepto}, {dinero(p.monto)} ({estadoPago(p) === "Vencido" ? "vencida el " : "vence el "}
              {formatearFecha(p.vencimiento)})
            </option>
          ))}
        </select>
      </Campo>
      <Campo etiqueta="Método">
        <select className="control" value={metodo} onChange={(e) => setMetodo(e.target.value)}>
          {config.ventas.metodosPago.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
      </Campo>
      {pago && (
        <div className="flex items-baseline justify-between rounded-[14px] bg-white/[0.04] px-4 py-3">
          <span className="etiqueta">Monto a registrar</span>
          <span className="cifra !text-[24px]">{dinero(pago.monto)}</span>
        </div>
      )}
      <Acciones enviando={enviando} texto="Registrar pago" onCancelar={cerrar} />
    </form>
  );
}

function VistaCuotas({ monto, cuotas, primero }: { monto: number; cuotas: number; primero: string }) {
  const montos = monto > 0 ? dividir(monto, cuotas) : [];
  return (
    <div className="rounded-[14px] bg-white/[0.04] p-3">
      <p className="etiqueta px-1 mb-2">Se van a generar {cuotas === 1 ? "un pago único" : `${cuotas} cuotas`}</p>
      <ul className="grid gap-1 max-h-40 overflow-y-auto scroll-fino">
        <AnimatePresence initial={false}>
          {montos.map((m, i) => (
            <motion.li
              key={`${cuotas}-${i}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0, transition: { delay: i * 0.03, duration: 0.3 } }}
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
              className="flex justify-between px-1 text-[13px]"
            >
              <span className="text-texto-2">
                {cuotas === 1 ? "Pago único" : `Cuota ${i + 1}`} · {formatearFecha(sumarDias(primero, i * config.ventas.diasEntreCuotas))}
              </span>
              <span className="num text-numero">{dinero(m, m % 1 ? 2 : 0)}</span>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}

function DialogoConvertir({ leadId, cerrar }: { leadId: string; cerrar: () => void }) {
  const lead = useCRM((s) => s.registros.leads.find((l) => l.id === leadId)) as Lead | undefined;
  const catalogo = useCRM((s) => s.registros.catalogo);
  const [catalogoId, setCatalogoId] = useState(lead?.catalogoId ?? catalogo[0]?.id ?? "");
  const item = catalogo.find((c) => c.id === catalogoId);
  const [monto, setMonto] = useState<number>(Number(item?.precio ?? 0));
  const [cuotas, setCuotas] = useState(config.ventas.planesCuotas[0]);
  const [responsable, setResponsable] = useState(lead?.responsableId ?? "");
  const [seguimiento, setSeguimiento] = useState("");
  const [enviando, setEnviando] = useState(false);
  if (!lead) return null;
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    const r = await accion("convertirLeadEnCliente", {
      leadId,
      catalogoId: catalogoId || null,
      monto,
      cuotas,
      responsableId: responsable || null,
      seguimientoId: seguimiento || null,
    });
    setEnviando(false);
    if (r) {
      cerrar();
      // Cierre ganado: barrido de luz lila sobre la tarjeta y los ingresos ruedan hacia arriba.
      const st = useCRM.getState();
      st.setBarrido(leadId);
      setTimeout(() => useCRM.getState().barrido === leadId && useCRM.getState().setBarrido(null), 1400);
      const { toast } = await import("sonner");
      toast.success(`${lead.nombre} ahora es ${config.entidades.clientes.singular.toLowerCase()}`, { description: `${dinero(monto)} en ${cuotas === 1 ? "un pago" : `${cuotas} cuotas`}` });
    }
  };
  return (
    <form onSubmit={enviar} className="grid gap-4">
      <Campo etiqueta={config.entidades.catalogo.singular}>
        <select
          className="control"
          value={catalogoId}
          onChange={(e) => {
            setCatalogoId(e.target.value);
            const p = catalogo.find((c) => c.id === e.target.value)?.precio;
            if (p) setMonto(Number(p));
          }}
        >
          {catalogo.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre}
            </option>
          ))}
        </select>
      </Campo>
      <Campo etiqueta="Monto total">
        <input className="control num" inputMode="decimal" value={monto || ""} onChange={(e) => setMonto(Number(e.target.value.replace(/[^\d.]/g, "")))} required />
      </Campo>
      <div className="grid gap-1.5">
        <span className="etiqueta">Plan de pago</span>
        <Segmentado
          etiqueta="Cantidad de cuotas"
          valor={String(cuotas)}
          onCambio={(v) => setCuotas(Number(v))}
          opciones={config.ventas.planesCuotas.map((n) => ({ valor: String(n), texto: n === 1 ? "Contado" : `${n} cuotas` }))}
        />
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <Miembros valor={responsable} onCambio={setResponsable} rol="cierre" etiqueta={config.roles.cierre} />
        <Miembros valor={seguimiento} onCambio={setSeguimiento} rol="seguimiento" etiqueta={config.roles.seguimiento} />
      </div>
      <VistaCuotas monto={monto} cuotas={cuotas} primero={hoyISO()} />
      <Acciones enviando={enviando} texto={`Convertir en ${config.entidades.clientes.singular.toLowerCase()}`} onCancelar={cerrar} />
    </form>
  );
}

function DialogoVenta({ clienteId, cerrar }: { clienteId?: string; cerrar: () => void }) {
  const clientes = useCRM((s) => s.registros.clientes);
  const catalogo = useCRM((s) => s.registros.catalogo);
  const [cliente, setCliente] = useState(clienteId ?? clientes[0]?.id ?? "");
  const [catalogoId, setCatalogoId] = useState(catalogo[0]?.id ?? "");
  const [monto, setMonto] = useState<number>(Number(catalogo[0]?.precio ?? 0));
  const [cuotas, setCuotas] = useState(config.ventas.planesCuotas[0]);
  const [primero, setPrimero] = useState(hoyISO());
  const [responsable, setResponsable] = useState("");
  const [enviando, setEnviando] = useState(false);
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    const r = await accion(
      "crearVenta",
      { clienteId: cliente, catalogoId: catalogoId || null, monto, cuotas, primerVencimiento: primero, responsableId: responsable || null },
      `${config.entidades.ventas.singular} ${config.entidades.ventas.genero === "f" ? "creada" : "creado"}`,
    );
    setEnviando(false);
    if (r) cerrar();
  };
  if (!clientes.length) return <p className="text-[14px] text-texto-2">Primero necesitás al menos {config.entidades.clientes.genero === "f" ? "una" : "un"} {config.entidades.clientes.singular.toLowerCase()}.</p>;
  return (
    <form onSubmit={enviar} className="grid gap-4">
      <div className="grid sm:grid-cols-2 gap-3">
        <Campo etiqueta={config.entidades.clientes.singular}>
          <select className="control" value={cliente} onChange={(e) => setCliente(e.target.value)}>
            {clientes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
        </Campo>
        <Campo etiqueta={config.entidades.catalogo.singular}>
          <select
            className="control"
            value={catalogoId}
            onChange={(e) => {
              setCatalogoId(e.target.value);
              const p = catalogo.find((c) => c.id === e.target.value)?.precio;
              if (p) setMonto(Number(p));
            }}
          >
            {catalogo.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
        </Campo>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <Campo etiqueta="Monto total">
          <input className="control num" inputMode="decimal" value={monto || ""} onChange={(e) => setMonto(Number(e.target.value.replace(/[^\d.]/g, "")))} required />
        </Campo>
        <Campo etiqueta="Primer vencimiento">
          <input type="date" className="control num" value={primero} onChange={(e) => setPrimero(e.target.value)} />
        </Campo>
      </div>
      <div className="grid gap-1.5">
        <span className="etiqueta">Plan de pago</span>
        <Segmentado etiqueta="Cantidad de cuotas" valor={String(cuotas)} onCambio={(v) => setCuotas(Number(v))} opciones={config.ventas.planesCuotas.map((n) => ({ valor: String(n), texto: n === 1 ? "Contado" : `${n} cuotas` }))} />
      </div>
      <Miembros valor={responsable} onCambio={setResponsable} rol="cierre" etiqueta={config.roles.cierre} />
      <VistaCuotas monto={monto} cuotas={cuotas} primero={primero} />
      <Acciones enviando={enviando} texto={`Crear ${config.entidades.ventas.singular.toLowerCase()}`} onCancelar={cerrar} />
    </form>
  );
}

function DialogoCerrarCita({ citaId, estadoInicial, cerrar }: { citaId: string; estadoInicial?: string; cerrar: () => void }) {
  const cita = useCRM((s) => s.registros.citas.find((c) => c.id === citaId));
  const lead = useCRM((s) => s.registros.leads.find((l) => l.id === cita?.leadId));
  const [estado, setEstado] = useState(estadoInicial ?? "Realizada");
  const [resultado, setResultado] = useState(config.citas.resultados[0]);
  const [notas, setNotas] = useState(cita?.notas ?? "");
  const [etapa, setEtapa] = useState(lead?.etapa ?? "");
  const [enviando, setEnviando] = useState(false);
  const estados = useMemo(() => ESTADOS_CITA.filter((e) => e !== "Agendada"), []);
  if (!cita) return null;
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    const r = await accion(
      "cerrarCita",
      { citaId, estado, resultado: estado === "Realizada" ? resultado : null, notas: notas || undefined, etapaLead: lead && etapa && etapa !== lead.etapa ? etapa : undefined },
      "Guardado",
    );
    setEnviando(false);
    if (r) cerrar();
  };
  return (
    <form onSubmit={enviar} className="grid gap-4">
      <Segmentado etiqueta="Estado" valor={estado} onCambio={setEstado} opciones={estados.map((e) => ({ valor: e, texto: e }))} />
      {estado === "Realizada" && (
        <Campo etiqueta="Resultado">
          <select className="control" value={resultado} onChange={(e) => setResultado(e.target.value)}>
            {config.citas.resultados.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </Campo>
      )}
      {lead && (
        <Campo etiqueta={`Etapa de ${lead.nombre}`}>
          <select className="control" value={etapa} onChange={(e) => setEtapa(e.target.value)}>
            {config.pipeline.etapas
              .filter((x) => x.tipo !== "ganada")
              .map((x) => (
                <option key={x.id} value={x.id}>
                  {x.nombre}
                </option>
              ))}
          </select>
        </Campo>
      )}
      <Campo etiqueta="Notas">
        <textarea className="control !h-auto min-h-[88px] py-2.5" value={notas} onChange={(e) => setNotas(e.target.value)} />
      </Campo>
      <Acciones enviando={enviando} texto="Guardar resultado" onCancelar={cerrar} />
    </form>
  );
}

/** Monta el diálogo global activo. */
export function DialogosGlobales() {
  const d = useCRM((s) => s.dialogo);
  const abrir = useCRM((s) => s.abrirDialogo);
  const cerrar = () => abrir(null);
  const e = config.entidades;
  const meta: { titulo: string; descripcion?: string } | null = !d
    ? null
    : d.tipo === "nuevo"
      ? { titulo: nuevo(esquema[d.tabla].genero, esquema[d.tabla].singular) }
      : d.tipo === "agendar"
        ? { titulo: `Agendar ${e.citas.singular.toLowerCase()}`, descripcion: "Se verifica que el responsable esté libre en ese horario." }
        : d.tipo === "pago"
          ? { titulo: "Registrar pago", descripcion: "Se marca como pagado con la fecha de hoy." }
          : d.tipo === "convertir"
            ? { titulo: `Convertir en ${e.clientes.singular.toLowerCase()}`, descripcion: `Se crea ${e.clientes.genero === "f" ? "la" : "el"} ${e.clientes.singular.toLowerCase()}, ${e.ventas.genero === "f" ? "la" : "el"} ${e.ventas.singular.toLowerCase()} y sus cuotas.` }
            : d.tipo === "venta"
              ? { titulo: nuevo(e.ventas.genero, e.ventas.singular), descripcion: `Las cuotas se generan cada ${config.ventas.diasEntreCuotas} días.` }
              : { titulo: `Cerrar ${e.citas.singular.toLowerCase()}` };

  return (
    <Dialogo abierto={Boolean(d)} onCerrar={cerrar} titulo={meta?.titulo ?? ""} descripcion={meta?.descripcion} ancho={d?.tipo === "convertir" || d?.tipo === "venta" ? 560 : 500}>
      {d?.tipo === "nuevo" && <DialogoNuevo tabla={d.tabla} valores={d.valores} cerrar={cerrar} />}
      {d?.tipo === "agendar" && <DialogoAgendar d={d} cerrar={cerrar} />}
      {d?.tipo === "pago" && <DialogoPago pagoId={d.pagoId} cerrar={cerrar} />}
      {d?.tipo === "convertir" && <DialogoConvertir leadId={d.leadId} cerrar={cerrar} />}
      {d?.tipo === "venta" && <DialogoVenta clienteId={d.clienteId} cerrar={cerrar} />}
      {d?.tipo === "cerrarCita" && <DialogoCerrarCita citaId={d.citaId} estadoInicial={d.estado} cerrar={cerrar} />}
    </Dialogo>
  );
}
