"use client";
import { useEffect, useState } from "react";
import { LogOut, RefreshCw } from "lucide-react";
import { config, configurado } from "@/config";
import { useCRM } from "@/cliente/store";
import { pedir } from "@/cliente/api";
import { sincronizar } from "@/cliente/sincronizacion";
import { formatearFecha } from "@/lib/fechas";
import { Tarjeta } from "../ui/Tarjeta";
import { Segmentado } from "../ui/Segmentado";
import { Entra, Modulo } from "./Modulo";

interface EstadoBase {
  proveedor: string;
  tamanoBytes: number;
  version: string;
  cambiosRegistrados: number;
  ultimoCambio: string | null;
  latenciaMs: number;
  directa: boolean;
  tiempoReal: { escuchando: boolean; pestañas: number; ultimoEvento: string | null };
}

const MODOS = { vivo: "Tiempo real", sincronizando: "Reconectando", manual: "Manual", sinConexion: "Sin conexión, solo lectura", arrancando: "Conectando" } as const;

function Fila({ etiqueta, valor }: { etiqueta: string; valor: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 min-h-11 border-b border-white/[0.05] last:border-0">
      <span className="etiqueta">{etiqueta}</span>
      <span className="text-[13.5px] text-right num">{valor}</span>
    </div>
  );
}

function Interruptor({ activo, onCambio, etiqueta }: { activo: boolean; onCambio: (v: boolean) => void; etiqueta: string }) {
  return (
    <div className="flex items-center justify-between min-h-12 border-b border-white/[0.05] last:border-0">
      <span className="text-[13.5px]">{etiqueta}</span>
      <button role="switch" aria-checked={activo} aria-label={etiqueta} onClick={() => onCambio(!activo)} className={`relative h-7 w-12 rounded-full border transition-colors ${activo ? "bg-violeta/70 border-lila/50" : "bg-white/[0.06] border-white/15"}`}>
        <span className={`absolute top-0.5 size-[22px] rounded-full bg-white transition-transform duration-300 ease-resorte ${activo ? "translate-x-[22px]" : "translate-x-0.5"}`} />
      </button>
    </div>
  );
}

export function Sistema() {
  const conexion = useCRM((s) => s.conexion);
  const ultima = useCRM((s) => s.ultimaSincronizacion);
  const prefs = useCRM((s) => s.prefs);
  const setPrefs = useCRM((s) => s.setPrefs);
  const [estado, setEstado] = useState<EstadoBase | null>(null);
  const [error, setError] = useState("");
  const cargar = () =>
    pedir<EstadoBase>("/api/estado")
      .then((e) => (setEstado(e), setError("")))
      .catch((e: Error) => setError(e.message));
  useEffect(() => {
    void cargar();
  }, []);

  return (
    <Modulo
      titulo="Sistema"
      subtitulo="Estado de la conexión con la base de datos y preferencias de esta pantalla."
      acciones={
        <button className="boton boton-primario" onClick={() => void sincronizar().then(cargar)}>
          <RefreshCw size={15} /> Sincronizar todo
        </button>
      }
    >
      <div className="grid gap-4 md:gap-5 lg:grid-cols-2">
        <Entra i={1}>
          <Tarjeta className="p-5 md:p-6 h-full" estado={conexion === "sinConexion" ? "alerta" : conexion === "manual" ? "atencion" : "normal"}>
            <h2 className="text-[15px] font-medium mb-3">Conexión</h2>
            <Fila etiqueta="Modo de sincronización" valor={MODOS[conexion]} />
            <Fila etiqueta="Última sincronización" valor={ultima ? formatearFecha(ultima, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }) : "Nunca"} />
            <Fila etiqueta="Base de datos" valor={estado ? `${estado.proveedor} · ${estado.version}` : error || "Consultando"} />
            <Fila etiqueta="Latencia" valor={estado ? `${estado.latenciaMs} ms` : ""} />
            <Fila etiqueta="Tamaño" valor={estado ? `${(estado.tamanoBytes / 1024 / 1024).toFixed(1)} MB de 512 MB del plan gratis de Neon` : ""} />
            <Fila etiqueta="Conexión directa para tiempo real" valor={estado ? (estado.directa ? "Configurada" : "Usa la misma conexión (definí DATABASE_URL_UNPOOLED en Neon)") : ""} />
            <Fila etiqueta="Pestañas escuchando en este servidor" valor={estado?.tiempoReal.pestañas ?? ""} />
            <Fila etiqueta="Cambios registrados" valor={estado?.cambiosRegistrados ?? ""} />
          </Tarjeta>
        </Entra>
        <Entra i={2}>
          <Tarjeta className="p-5 md:p-6 h-full">
            <h2 className="text-[15px] font-medium mb-3">Preferencias de pantalla</h2>
            <Interruptor etiqueta="Luz que sigue al cursor" activo={prefs.luzCursor} onCambio={(v) => setPrefs({ luzCursor: v })} />
            <Interruptor etiqueta="Inclinación de tarjetas en Inicio" activo={prefs.inclinacion} onCambio={(v) => setPrefs({ inclinacion: v })} />
            <div className="flex flex-wrap items-center justify-between gap-3 min-h-14">
              <span className="text-[13.5px]">Fondo</span>
              <Segmentado
                etiqueta="Modo del fondo"
                valor={prefs.fondo}
                onCambio={(v) => setPrefs({ fondo: v })}
                opciones={[
                  { valor: "auto", texto: "Automático" },
                  { valor: "shader", texto: "Aurora" },
                  { valor: "css", texto: "Liviano" },
                ]}
              />
            </div>
            <h2 className="text-[15px] font-medium mt-6 mb-3">Negocio</h2>
            <Fila etiqueta="Negocio" valor={config.marca.negocio} />
            <Fila etiqueta="Rubro" valor={config.rubro} />
            <Fila etiqueta="Moneda y zona" valor={`${config.region.moneda.codigo} · ${config.region.zonaHoraria}`} />
            <Fila etiqueta="Instalación guiada" valor={configurado ? "Completada" : "Pendiente: pedile a Claude que instale el repositorio"} />
            <button
              className="boton mt-5"
              onClick={async () => {
                await pedir("/api/sesion", { method: "DELETE" }).catch(() => null);
                window.location.href = "/ingresar";
              }}
            >
              <LogOut size={15} /> Cerrar sesión
            </button>
          </Tarjeta>
        </Entra>
      </div>
    </Modulo>
  );
}
