"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform, type MotionValue } from "motion/react";
import { MoreHorizontal } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import * as P from "@radix-ui/react-popover";
import clsx from "clsx";
import { useCRM } from "@/cliente/store";
import { MODULOS, moduloDeRuta, type Modulo } from "@/cliente/modulos";
import { hoyISO, fechaLocal } from "@/lib/fechas";
import { resorteBadge, resorteIndicador } from "../ui/movimiento";

function useBadges() {
  const citas = useCRM((s) => s.registros.citas);
  const pagos = useCRM((s) => s.registros.pagos);
  return useMemo(() => {
    const hoy = hoyISO();
    const ahora = new Date().toISOString();
    return {
      agenda: citas.filter((c) => c.estado === "Agendada" && fechaLocal(new Date(c.inicio)) === hoy && c.inicio >= ahora).length,
      finanzas: pagos.filter((p) => p.estado !== "Pagado" && p.vencimiento < hoy).length,
    } as Record<string, number>;
  }, [citas, pagos]);
}

function Badge({ n }: { n: number }) {
  return (
    <AnimatePresence>
      {n > 0 && (
        <motion.span
          key="b"
          initial={{ scale: 0 }}
          animate={{ scale: 1, transition: resorteBadge }}
          exit={{ scale: 0, transition: { duration: 0.15 } }}
          className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-magenta text-[10.5px] leading-[18px] text-center font-semibold text-white num shadow-[0_4px_12px_-2px_rgba(242,57,255,.7)]"
        >
          {n > 99 ? "99+" : n}
        </motion.span>
      )}
    </AnimatePresence>
  );
}

function IconoDock({ m, mouseX, activo, badge }: { m: Modulo; mouseX: MotionValue<number>; activo: boolean; badge: number }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const distancia = useTransform(mouseX, (x) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r || x === Infinity) return 999;
    return x - (r.left + r.width / 2);
  });
  const escalaObjetivo = useTransform(distancia, [-140, 0, 140], [1, 1.35, 1], { clamp: true });
  const escala = useSpring(escalaObjetivo, { stiffness: 320, damping: 24, mass: 0.4 });
  const y = useTransform(escala, [1, 1.35], [0, -8]);
  const [hover, setHover] = useState(false);
  const Icono = m.icono;
  return (
    <Link
      ref={ref}
      href={m.ruta}
      aria-label={m.titulo}
      aria-current={activo ? "page" : undefined}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
      className="relative grid place-items-center size-11 rounded-[14px] outline-offset-4"
    >
      <AnimatePresence>
        {hover && (
          <motion.span
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.18 } }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            className="flotante absolute -top-11 px-2.5 py-1 rounded-[9px] text-[12px] whitespace-nowrap pointer-events-none"
          >
            {m.titulo}
          </motion.span>
        )}
      </AnimatePresence>
      <motion.span
        style={{ scale: escala, y }}
        className={clsx(
          "relative grid place-items-center size-11 rounded-[14px] border transition-colors",
          activo ? "bg-white/[0.12] border-lila/40 text-white" : "bg-white/[0.04] border-white/[0.06] text-texto-2 hover:text-texto",
        )}
      >
        <Icono size={19} strokeWidth={1.7} />
        <Badge n={badge} />
      </motion.span>
      {activo && (
        <motion.span
          layoutId="dock-activo"
          transition={resorteIndicador}
          className="absolute -bottom-2 h-1 w-4 rounded-full bg-lila shadow-[0_0_12px_2px_rgba(201,168,255,.8)]"
        />
      )}
    </Link>
  );
}

/** Dock flotante con magnificación (escritorio) y barra inferior fija (celular). */
export function Dock() {
  const ruta = usePathname();
  const activo = moduloDeRuta(ruta);
  const badges = useBadges();
  const mouseX = useMotionValue(Infinity);

  const principales = MODULOS.filter((m) => m.principal);
  const resto = MODULOS.filter((m) => !m.principal);

  return (
    <>
      <nav aria-label="Módulos" className="hidden md:flex fixed bottom-5 left-1/2 -translate-x-1/2 z-30">
        <div
          onPointerMove={(e) => e.pointerType === "mouse" && mouseX.set(e.clientX)}
          onPointerLeave={() => mouseX.set(Infinity)}
          className="flotante flex items-end gap-2 px-3 py-2.5 rounded-[22px]"
        >
          {MODULOS.map((m, i) => (
            <div key={m.id} className="flex items-end gap-2">
              {i === 5 && <span className="w-px h-7 bg-white/10 self-center mx-0.5" aria-hidden />}
              <IconoDock m={m} mouseX={mouseX} activo={activo.id === m.id} badge={badges[m.id] ?? 0} />
            </div>
          ))}
          {/* Posición reservada para el agente de IA (se suma en una sesión futura). */}
          <div data-espacio-agente-dock className="contents" />
        </div>
      </nav>

      <nav aria-label="Módulos" className="md:hidden fixed bottom-0 inset-x-0 z-30 flotante !rounded-none border-t border-white/10 pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-6 h-[64px]">
          {principales.map((m) => {
            const Icono = m.icono;
            const sel = activo.id === m.id;
            return (
              <Link key={m.id} href={m.ruta} aria-current={sel ? "page" : undefined} className={clsx("relative flex flex-col items-center justify-center gap-1 text-[10.5px]", sel ? "text-white" : "text-texto-2")}>
                <span className="relative">
                  <Icono size={20} strokeWidth={1.7} />
                  <Badge n={badges[m.id] ?? 0} />
                </span>
                <span className="truncate max-w-[60px]">{m.titulo}</span>
                {sel && <motion.span layoutId="barra-activo" transition={resorteIndicador} className="absolute top-0 h-0.5 w-8 rounded-full bg-lila" />}
              </Link>
            );
          })}
          <P.Root>
            <P.Trigger className={clsx("flex flex-col items-center justify-center gap-1 text-[10.5px]", resto.some((m) => m.id === activo.id) ? "text-white" : "text-texto-2")}>
              <MoreHorizontal size={20} />
              Más
            </P.Trigger>
            <P.Portal>
              <P.Content side="top" align="end" sideOffset={8} className="flotante z-50 rounded-[18px] p-1.5 mr-2 w-56">
                {resto.map((m) => {
                  const Icono = m.icono;
                  return (
                    <P.Close asChild key={m.id}>
                      <Link href={m.ruta} className="flex items-center gap-3 h-11 px-3 rounded-[12px] text-[14px] hover:bg-white/[0.06]">
                        <Icono size={18} strokeWidth={1.7} className="text-texto-2" /> {m.titulo}
                      </Link>
                    </P.Close>
                  );
                })}
              </P.Content>
            </P.Portal>
          </P.Root>
        </div>
      </nav>
    </>
  );
}
