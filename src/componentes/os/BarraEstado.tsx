"use client";
import { Bell, RefreshCw, Search } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { ViewTransition, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { config } from "@/config";
import { useCRM, type EstadoConexion } from "@/cliente/store";
import { sincronizar } from "@/cliente/sincronizacion";
import { moduloDeRuta } from "@/cliente/modulos";
import { CentroActividad } from "./CentroActividad";
import { resorteBadge } from "../ui/movimiento";

const TEXTOS: Record<EstadoConexion, string> = {
  arrancando: "Conectando",
  vivo: "En vivo",
  sincronizando: "Sincronizando",
  manual: "Manual",
  sinConexion: "Sin conexión",
};

function IndicadorConexion() {
  const conexion = useCRM((s) => s.conexion);
  const latidos = useCRM((s) => s.latidos);
  const [haz, setHaz] = useState(false);
  useEffect(() => {
    if (!latidos) return;
    setHaz(true);
    const t = setTimeout(() => setHaz(false), 1300);
    return () => clearTimeout(t);
  }, [latidos]);
  const sincronizando = conexion === "sincronizando" || conexion === "arrancando" || haz;
  return (
    <div className="flex items-center gap-1.5">
      <div
        role="status"
        aria-live="polite"
        className={clsx("relative flex items-center gap-2 h-8 px-3 rounded-full border border-lila/15 bg-white/[0.04] text-[12px]", sincronizando && "haz-borde")}
      >
        <span
          className={clsx(
            conexion === "vivo" ? "punto-vivo" : "size-2 rounded-full",
            conexion === "manual" && "bg-lila",
            conexion === "sinConexion" && "bg-alerta",
            (conexion === "sincronizando" || conexion === "arrancando") && "bg-turquesa/70",
          )}
        />
        <span className={conexion === "sinConexion" ? "text-alerta" : "text-texto-2"}>{TEXTOS[conexion]}</span>
      </div>
      {(conexion === "manual" || conexion === "sinConexion") && (
        <button onClick={() => void sincronizar()} className="boton !min-h-8 !h-8 !px-3 text-[12px]">
          <RefreshCw size={13} /> Sincronizar
        </button>
      )}
    </div>
  );
}

function Reloj() {
  const [ahora, setAhora] = useState<Date | null>(null);
  useEffect(() => {
    setAhora(new Date());
    const i = setInterval(() => setAhora(new Date()), 15_000);
    return () => clearInterval(i);
  }, []);
  if (!ahora) return <span className="w-11" />;
  return (
    <time className="text-[13px] text-texto-2 w-11 text-right">
      {new Intl.DateTimeFormat(config.region.locale, { timeZone: config.region.zonaHoraria, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(ahora)}
    </time>
  );
}

export function BarraEstado() {
  const ruta = usePathname();
  const modulo = moduloDeRuta(ruta);
  const setPaleta = useCRM((s) => s.setPaleta);
  const actividadAbierta = useCRM((s) => s.actividadAbierta);
  const setActividad = useCRM((s) => s.setActividad);
  const actividad = useCRM((s) => s.actividad);
  const [vistos, setVistos] = useState<number>(0);
  useEffect(() => {
    if (actividadAbierta) setVistos(actividad[0]?.id ?? 0);
  }, [actividadAbierta, actividad]);
  useEffect(() => {
    if (!vistos && actividad.length) setVistos(actividad[0].id);
  }, [actividad, vistos]);
  const nuevas = actividad.filter((a) => a.id > vistos).length;
  const [mac, setMac] = useState(true);
  useEffect(() => setMac(/Mac|iPhone|iPad/.test(navigator.platform)), []);

  return (
    <header className="relative z-20 flex items-center gap-3 h-[60px] px-4 md:px-6 border-b border-white/[0.06]" style={{ viewTransitionName: "barra-estado" }}>
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="size-6 rounded-[8px] bg-gradient-to-br from-violeta to-magenta shadow-[0_0_20px_-4px_rgba(242,57,255,.8)] shrink-0" aria-hidden />
        <span className="text-[14px] font-semibold tracking-[-0.02em] whitespace-nowrap hidden sm:inline">{config.marca.nombreSistema}</span>
        <span className="text-texto-3 hidden sm:inline" aria-hidden>
          /
        </span>
        <ViewTransition name="titulo-modulo" share="titulo-modulo" default="none">
          <span className="text-[14px] text-texto-2 truncate">{modulo.titulo}</span>
        </ViewTransition>
      </div>
      <div className="ml-auto flex items-center gap-1.5 md:gap-2.5">
        <div className="hidden md:block">
          <IndicadorConexion />
        </div>
        <button onClick={() => setPaleta(true)} className="boton !min-h-9 !h-9 !px-3 text-[13px] text-texto-2" aria-label="Buscar (atajo Cmd o Ctrl más K)">
          <Search size={15} />
          <span className="hidden lg:inline">Buscar</span>
          <kbd className="hidden lg:inline text-[11px] text-texto-3 font-mono">{mac ? "⌘K" : "Ctrl K"}</kbd>
        </button>
        <CentroActividad abierto={actividadAbierta} onCambio={setActividad}>
          <button className="boton boton-fantasma relative !min-h-11 !px-2.5" aria-label={`Actividad${nuevas ? `, ${nuevas} sin ver` : ""}`}>
            <Bell size={17} />
            <AnimatePresence>
              {nuevas > 0 && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1, transition: resorteBadge }}
                  exit={{ scale: 0, transition: { duration: 0.15 } }}
                  className="absolute top-1.5 right-1.5 min-w-4 h-4 px-1 rounded-full bg-magenta text-[10px] leading-4 font-semibold text-white num"
                >
                  {nuevas > 9 ? "9+" : nuevas}
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </CentroActividad>
        <Reloj />
      </div>
      <div className="md:hidden absolute left-4 -bottom-0 translate-y-1/2 z-10">
        <IndicadorConexionMovil />
      </div>
    </header>
  );
}

function IndicadorConexionMovil() {
  const conexion = useCRM((s) => s.conexion);
  if (conexion === "vivo") return null;
  return <IndicadorConexion />;
}
