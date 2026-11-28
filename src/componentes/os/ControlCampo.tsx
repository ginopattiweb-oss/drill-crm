"use client";
import { Star } from "lucide-react";
import { useEffect, useState } from "react";
import clsx from "clsx";
import { esquema, type CampoDef } from "@/config";
import { useCRM } from "@/cliente/store";
import { nombreRegistro } from "@/cliente/util";
import { formatearFecha } from "@/lib/fechas";
import { dinero } from "@/lib/formato";
import type { RegistroBase, Valor } from "@/tipos";

/** Pasa un ISO a "AAAA-MM-DDTHH:MM" en hora local del navegador para <input type="datetime-local">. */
function aLocal(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function textoOpcion(c: CampoDef, v: string) {
  return c.etiquetasOpciones?.[v] ?? v;
}

/** Valor legible de un campo, para grillas y tarjetas. */
export function mostrarValor(c: CampoDef, v: Valor): string {
  if (v === null || v === undefined || v === "") return "";
  switch (c.tipo) {
    case "moneda":
      return dinero(Number(v));
    case "porcentaje":
      return `${Math.round(Number(v))}%`;
    case "fecha":
      return formatearFecha(String(v), { day: "numeric", month: "short", year: "numeric" });
    case "fechaHora":
      return formatearFecha(String(v), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    case "casilla":
      return v ? "Sí" : "No";
    case "valoracion":
      return "★".repeat(Number(v));
    case "seleccion":
      return textoOpcion(c, String(v));
    case "multiple":
      return (v as string[]).join(", ");
    case "vinculo": {
      const t = c.vinculo!;
      const r = (useCRM.getState().registros[t] as RegistroBase[]).find((x) => x.id === v);
      return nombreRegistro(t, r);
    }
    default:
      return String(v);
  }
}

/**
 * Control de edición para cualquier tipo de campo. Guarda al salir del campo (texto, número)
 * o al instante (selección, casilla, valoración, fecha, vínculo).
 */
export function ControlCampo({ campo, valor, onGuardar, id, autoFocus }: {
  campo: CampoDef;
  valor: Valor;
  onGuardar: (v: unknown) => void;
  id?: string;
  autoFocus?: boolean;
}) {
  const [local, setLocal] = useState<string>(valor === null || valor === undefined ? "" : String(valor));
  useEffect(() => setLocal(valor === null || valor === undefined ? "" : String(valor)), [valor]);
  const registros = useCRM((s) => (campo.vinculo ? s.registros[campo.vinculo] : null)) as RegistroBase[] | null;
  const comun = { id, autoFocus, disabled: campo.soloLectura, "aria-label": campo.etiqueta };

  const guardarTexto = () => {
    const actual = valor === null || valor === undefined ? "" : String(valor);
    if (local === actual) return;
    if (["numero", "moneda", "porcentaje"].includes(campo.tipo)) onGuardar(local === "" ? null : Number(local.replace(",", ".")));
    else onGuardar(local === "" ? null : local);
  };

  switch (campo.tipo) {
    case "textoLargo":
      return <textarea {...comun} className="control !h-auto min-h-[88px] py-2.5 w-full resize-y" value={local} onChange={(e) => setLocal(e.target.value)} onBlur={guardarTexto} />;
    case "numero":
    case "moneda":
    case "porcentaje":
      return (
        <div className="relative">
          {campo.tipo === "moneda" && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-texto-3 text-[13px]">{dinero(0).split(" ")[0]}</span>}
          <input
            {...comun}
            inputMode="decimal"
            className={clsx("control w-full num", campo.tipo === "moneda" && "pl-11")}
            value={local}
            onChange={(e) => setLocal(e.target.value.replace(/[^\d.,-]/g, ""))}
            onBlur={guardarTexto}
            onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
          />
          {campo.tipo === "porcentaje" && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-texto-3 text-[13px]">%</span>}
        </div>
      );
    case "fecha":
      return <input {...comun} type="date" className="control w-full num" value={local.slice(0, 10)} onChange={(e) => onGuardar(e.target.value || null)} />;
    case "fechaHora":
      return (
        <input
          {...comun}
          type="datetime-local"
          className="control w-full num"
          value={aLocal(valor as string | null)}
          onChange={(e) => e.target.value && onGuardar(new Date(e.target.value).toISOString())}
        />
      );
    case "seleccion":
      return (
        <select {...comun} className="control w-full" value={local} onChange={(e) => onGuardar(e.target.value || null)}>
          <option value="">Sin definir</option>
          {campo.opciones?.map((o) => (
            <option key={o} value={o}>
              {textoOpcion(campo, o)}
            </option>
          ))}
        </select>
      );
    case "multiple": {
      const sel = new Set((valor as string[] | null) ?? []);
      return (
        <div className="flex flex-wrap gap-1.5">
          {campo.opciones?.map((o) => (
            <button
              key={o}
              type="button"
              aria-pressed={sel.has(o)}
              onClick={() => {
                const n = new Set(sel);
                if (n.has(o)) n.delete(o);
                else n.add(o);
                onGuardar([...n]);
              }}
              className={clsx("chip !h-8 cursor-pointer", sel.has(o) ? "!bg-violeta/50 !border-lila/50" : "opacity-70")}
            >
              {o}
            </button>
          ))}
        </div>
      );
    }
    case "casilla":
      return (
        <button
          {...comun}
          type="button"
          role="switch"
          aria-checked={Boolean(valor)}
          onClick={() => onGuardar(!valor)}
          className={clsx("relative h-7 w-12 rounded-full border transition-colors", valor ? "bg-violeta/70 border-lila/50" : "bg-white/[0.06] border-white/15")}
        >
          <span className={clsx("absolute top-0.5 size-[22px] rounded-full bg-white transition-transform duration-300 ease-resorte", valor ? "translate-x-[22px]" : "translate-x-0.5")} />
        </button>
      );
    case "valoracion":
      return (
        <div className="flex gap-0.5" role="radiogroup" aria-label={campo.etiqueta}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={Number(valor) === n}
              aria-label={`${n} de 5`}
              onClick={() => onGuardar(Number(valor) === n ? 0 : n)}
              className="grid place-items-center size-9 rounded-[8px] hover:bg-white/[0.06]"
            >
              <Star size={18} className={n <= Number(valor ?? 0) ? "fill-lila text-lila" : "text-texto-3"} />
            </button>
          ))}
        </div>
      );
    case "vinculo":
      return (
        <select {...comun} className="control w-full" value={local} onChange={(e) => onGuardar(e.target.value || null)}>
          <option value="">Sin {esquema[campo.vinculo!].singular.toLowerCase()}</option>
          {(registros ?? []).map((r) => (
            <option key={r.id} value={r.id}>
              {nombreRegistro(campo.vinculo!, r)}
            </option>
          ))}
        </select>
      );
    default:
      return (
        <input
          {...comun}
          type={campo.tipo === "email" ? "email" : campo.tipo === "url" ? "url" : campo.tipo === "telefono" ? "tel" : "text"}
          className="control w-full"
          value={local}
          onChange={(e) => setLocal(e.target.value)}
          onBlur={guardarTexto}
          onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
        />
      );
  }
}
