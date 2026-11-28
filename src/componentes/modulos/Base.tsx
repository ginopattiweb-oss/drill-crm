"use client";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import clsx from "clsx";
import { esquema, TABLAS, type CampoDef, type Tabla } from "@/config";
import { useCRM } from "@/cliente/store";
import { eliminar, guardar } from "@/cliente/api";
import { nuevo } from "@/lib/formato";
import type { RegistroBase } from "@/tipos";
import { ControlCampo, mostrarValor } from "../os/ControlCampo";
import { Tarjeta } from "../ui/Tarjeta";
import { Vacio } from "../ui/Vacio";
import { Modulo } from "./Modulo";

const ANCHO: Partial<Record<CampoDef["tipo"], number>> = {
  textoLargo: 260,
  texto: 200,
  email: 220,
  vinculo: 190,
  fechaHora: 180,
  casilla: 90,
  valoracion: 130,
  numero: 110,
  porcentaje: 110,
};

function Celda({ tabla, registro, campo }: { tabla: Tabla; registro: RegistroBase; campo: CampoDef }) {
  const [editando, setEditando] = useState(false);
  const texto = mostrarValor(campo, registro[campo.clave]);
  if (editando && !campo.soloLectura) {
    return (
      <div
        className="w-full"
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) setEditando(false);
        }}
        onKeyDown={(e) => e.key === "Escape" && setEditando(false)}
      >
        <ControlCampo
          campo={campo}
          valor={registro[campo.clave]}
          autoFocus
          onGuardar={(v) => {
            void guardar(tabla, registro.id, { [campo.clave]: v });
            if (!["texto", "textoLargo", "email", "url", "telefono", "numero", "moneda", "porcentaje", "multiple"].includes(campo.tipo)) setEditando(false);
          }}
        />
      </div>
    );
  }
  return (
    <button
      disabled={campo.soloLectura}
      onClick={() => setEditando(true)}
      className={clsx(
        "w-full h-10 text-left px-2 rounded-[8px] truncate text-[13px] hover:bg-white/[0.05] disabled:hover:bg-transparent",
        ["moneda", "numero", "porcentaje", "fecha", "fechaHora"].includes(campo.tipo) && "num",
        campo.soloLectura ? "text-texto-3" : "text-texto",
      )}
      title={texto}
    >
      {texto || <span className="text-texto-3/60">vacío</span>}
    </button>
  );
}

export function Base() {
  const params = useSearchParams();
  const inicial = params.get("tabla");
  const [tabla, setTabla] = useState<Tabla>(inicial && (TABLAS as readonly string[]).includes(inicial) ? (inicial as Tabla) : "leads");
  const todos = useCRM((s) => s.registros);
  const registros = todos[tabla] as RegistroBase[];
  const abrirPanel = useCRM((s) => s.abrirPanel);
  const abrirDialogo = useCRM((s) => s.abrirDialogo);
  const [busqueda, setBusqueda] = useState("");
  const [orden, setOrden] = useState<{ clave: string; dir: 1 | -1 } | null>(null);
  const [borrar, setBorrar] = useState<string | null>(null);
  const def = esquema[tabla];
  const campos = def.campos;

  useEffect(() => {
    const id = params.get("id");
    if (id) {
      const fila = document.querySelector(`[data-fila="${id}"]`);
      fila?.scrollIntoView({ block: "center" });
    }
  }, [params]);

  const filas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    let r = q ? registros.filter((x) => campos.some((c) => mostrarValor(c, x[c.clave]).toLowerCase().includes(q))) : registros;
    if (orden) {
      const c = campos.find((x) => x.clave === orden.clave)!;
      r = [...r].sort((a, b) => {
        const va = a[c.clave];
        const vb = b[c.clave];
        if (va === vb) return 0;
        if (va === null || va === undefined || va === "") return 1;
        if (vb === null || vb === undefined || vb === "") return -1;
        const sa = typeof va === "number" ? va : mostrarValor(c, va);
        const sb = typeof vb === "number" ? vb : mostrarValor(c, vb);
        return (sa < sb ? -1 : 1) * orden.dir;
      });
    }
    return r;
  }, [registros, busqueda, orden, campos]);

  const contenedor = useRef<HTMLDivElement>(null);
  const virtual = useVirtualizer({ count: filas.length, getScrollElement: () => contenedor.current, estimateSize: () => 48, overscan: 10 });
  const anchoTotal = 56 + campos.reduce((a, c) => a + (ANCHO[c.tipo] ?? 160), 0) + 56;

  return (
    <Modulo
      titulo="Base"
      subtitulo="Todas las tablas del sistema. Hacé clic en una celda para editarla. Si se agrega un campo en la configuración, aparece acá solo."
      acciones={
        <button className="boton boton-primario" onClick={() => abrirDialogo({ tipo: "nuevo", tabla })}>
          <Plus size={16} /> {nuevo(def.genero, def.singular)}
        </button>
      }
    >
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <div role="tablist" aria-label="Tablas" className="flex flex-wrap gap-1.5">
          {TABLAS.map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={t === tabla}
              onClick={() => {
                setTabla(t);
                setOrden(null);
                setBusqueda("");
              }}
              className={clsx("chip !h-9 !px-3.5 !text-[13px] cursor-pointer", t === tabla ? "!bg-violeta/55 !border-lila/50 text-white" : "opacity-80 hover:opacity-100")}
            >
              {esquema[t].plural}
              <span className="text-texto-3 num">{todos[t].length}</span>
            </button>
          ))}
        </div>
        <input aria-label="Buscar en la tabla" placeholder="Buscar en la tabla" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} className="control !h-10 text-[13px] ml-auto w-full sm:w-64" />
      </div>
      <Tarjeta className="p-0 overflow-hidden">
        <div ref={contenedor} className="overflow-auto scroll-fino max-h-[calc(100dvh-340px)] min-h-[300px]">
          <div style={{ width: anchoTotal, minWidth: "100%" }}>
            <div className="sticky top-0 z-10 flex bg-[#160f33]/95 border-b border-white/[0.08]">
              <div className="w-14 shrink-0" />
              {campos.map((c) => (
                <button
                  key={c.clave}
                  style={{ width: ANCHO[c.tipo] ?? 160 }}
                  className="shrink-0 h-11 px-3 text-left text-[12px] text-texto-2 flex items-center gap-1 hover:text-texto"
                  onClick={() => setOrden((o) => (o?.clave === c.clave ? (o.dir === 1 ? { clave: c.clave, dir: -1 } : null) : { clave: c.clave, dir: 1 }))}
                  aria-sort={orden?.clave === c.clave ? (orden.dir === 1 ? "ascending" : "descending") : "none"}
                >
                  <span className="truncate">{c.etiqueta}</span>
                  {orden?.clave === c.clave && (orden.dir === 1 ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}
                </button>
              ))}
              <div className="w-14 shrink-0" />
            </div>
            {filas.length === 0 ? (
              <Vacio titulo={busqueda ? "Nada coincide" : `${def.plural}: sin registros`} texto={busqueda ? "Probá con otra búsqueda." : "Creá el primero con el botón de arriba."} />
            ) : (
              <div style={{ height: virtual.getTotalSize(), position: "relative" }}>
                {virtual.getVirtualItems().map((v) => {
                  const r = filas[v.index];
                  return (
                    <div
                      key={r.id}
                      data-fila={r.id}
                      className={clsx("absolute left-0 right-0 flex items-center border-b border-white/[0.04] hover:bg-white/[0.025]", params.get("id") === r.id && "bg-turquesa/[0.06]")}
                      style={{ transform: `translateY(${v.start}px)`, height: v.size }}
                    >
                      <button className="w-14 shrink-0 h-full text-[11px] text-texto-3 num hover:text-lila" onClick={() => abrirPanel(tabla, r.id)} aria-label="Abrir registro">
                        {v.index + 1}
                      </button>
                      {campos.map((c) => (
                        <div key={c.clave} style={{ width: ANCHO[c.tipo] ?? 160 }} className="shrink-0 px-1">
                          <Celda tabla={tabla} registro={r} campo={c} />
                        </div>
                      ))}
                      <div className="w-14 shrink-0 grid place-items-center">
                        {borrar === r.id ? (
                          <button className="boton boton-peligro !min-h-8 !h-8 !px-2 text-[11px]" onClick={() => (setBorrar(null), void eliminar(tabla, r.id))} onBlur={() => setBorrar(null)} autoFocus>
                            Borrar
                          </button>
                        ) : (
                          <button className="boton boton-fantasma !min-h-8 !px-2 text-texto-3 hover:text-alerta" aria-label="Eliminar fila" onClick={() => setBorrar(r.id)}>
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </Tarjeta>
      <p className="etiqueta mt-3 num">
        {filas.length} de {registros.length} {def.plural.toLowerCase()}
      </p>
    </Modulo>
  );
}
