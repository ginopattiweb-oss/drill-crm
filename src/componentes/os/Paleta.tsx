"use client";
import { Command } from "cmdk";
import * as D from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { CalendarPlus, CircleDollarSign, Plus, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { config, esquema, TABLAS, type Tabla } from "@/config";
import { useCRM } from "@/cliente/store";
import { MODULOS } from "@/cliente/modulos";
import { nuevo } from "@/lib/formato";
import type { RegistroBase } from "@/tipos";
import { mostrarValor } from "./ControlCampo";
import { resorteIndicador } from "../ui/movimiento";

/** Paleta de comandos: Cmd+K o Ctrl+K. Búsqueda difusa sobre todos los registros y acciones. */
export function Paleta() {
  const abierta = useCRM((s) => s.paletaAbierta);
  const setPaleta = useCRM((s) => s.setPaleta);
  const registros = useCRM((s) => s.registros);
  const abrirPanel = useCRM((s) => s.abrirPanel);
  const abrirDialogo = useCRM((s) => s.abrirDialogo);
  const router = useRouter();
  const [busqueda, setBusqueda] = useState("");
  const [seleccion, setSeleccion] = useState("");

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaleta(!useCRM.getState().paletaAbierta);
      }
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [setPaleta]);
  useEffect(() => {
    if (!abierta) setBusqueda("");
  }, [abierta]);

  const grupos = useMemo(
    () =>
      TABLAS.map((t) => {
        const def = esquema[t];
        const secundarios = def.campos.filter((c) => ["email", "telefono", "seleccion", "vinculo"].includes(c.tipo)).slice(0, 3);
        return {
          tabla: t,
          def,
          items: (registros[t] as RegistroBase[]).map((r) => ({
            id: r.id,
            titulo: String(r[def.campoPrincipal] ?? ""),
            detalle: secundarios.map((c) => mostrarValor(c, r[c.clave])).filter(Boolean).join("  ·  "),
          })),
        };
      }),
    [registros],
  );

  const ejecutar = (fn: () => void) => {
    setPaleta(false);
    fn();
  };

  const Item = ({ value, onSelect, children }: { value: string; onSelect: () => void; children: React.ReactNode }) => (
    <Command.Item value={value} onSelect={onSelect} className="relative flex items-center gap-3 min-h-11 px-3 rounded-[12px] text-[14px] cursor-pointer outline-none data-[selected=true]:text-white text-texto">
      {seleccion === value && <motion.span layoutId="paleta-sel" transition={resorteIndicador} className="absolute inset-0 rounded-[12px] bg-white/[0.08] border border-lila/25" />}
      <span className="relative z-[1] flex items-center gap-3 min-w-0 w-full">{children}</span>
    </Command.Item>
  );

  return (
    <D.Root open={abierta} onOpenChange={setPaleta}>
      <AnimatePresence>
        {abierta && (
          <D.Portal forceMount>
            <D.Overlay asChild forceMount>
              <motion.div className="fixed inset-0 z-50 bg-[#07040e]/50" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.14 } }} exit={{ opacity: 0, transition: { duration: 0.1 } }} />
            </D.Overlay>
            <D.Content asChild forceMount aria-describedby={undefined}>
              <motion.div
                initial={{ opacity: 0, scale: 0.98, y: -6 }}
                animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: 0.16, ease: [0.22, 1, 0.36, 1] } }}
                exit={{ opacity: 0, scale: 0.99, transition: { duration: 0.1 } }}
                className="flotante fixed left-1/2 top-[12vh] -translate-x-1/2 z-50 w-[min(640px,calc(100vw-32px))] rounded-[22px] overflow-hidden"
              >
                <D.Title className="sr-only">Buscar en el sistema</D.Title>
                <Command label="Buscar" value={seleccion} onValueChange={setSeleccion} loop>
                  <div className="flex items-center gap-3 px-5 h-[58px] border-b border-white/[0.07]">
                    <Search size={18} className="text-texto-2 shrink-0" />
                    <Command.Input
                      value={busqueda}
                      onValueChange={setBusqueda}
                      placeholder={`Buscar ${config.entidades.leads.plural.toLowerCase()}, ${config.entidades.clientes.plural.toLowerCase()}, acciones...`}
                      className="flex-1 bg-transparent outline-none text-[15px] placeholder:text-texto-3"
                    />
                    <kbd className="text-[11px] text-texto-3 font-mono">esc</kbd>
                  </div>
                  <Command.List className="max-h-[min(440px,60dvh)] overflow-y-auto scroll-fino p-2">
                    <Command.Empty className="py-10 text-center text-[13px] text-texto-2">Nada coincide con “{busqueda}”. Probá con otro nombre o un email.</Command.Empty>
                    <Command.Group heading="Acciones" className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2 [&_[cmdk-group-heading]]:text-[12px] [&_[cmdk-group-heading]]:text-texto-3">
                      <Item value="accion nuevo lead" onSelect={() => ejecutar(() => abrirDialogo({ tipo: "nuevo", tabla: "leads" }))}>
                        <Plus size={16} className="text-lila" /> {nuevo(config.entidades.leads.genero, config.entidades.leads.singular)}
                      </Item>
                      <Item value="accion agendar cita" onSelect={() => ejecutar(() => abrirDialogo({ tipo: "agendar" }))}>
                        <CalendarPlus size={16} className="text-lila" /> Agendar {config.entidades.citas.singular.toLowerCase()}
                      </Item>
                      <Item value="accion registrar pago" onSelect={() => ejecutar(() => abrirDialogo({ tipo: "pago" }))}>
                        <CircleDollarSign size={16} className="text-lila" /> Registrar pago
                      </Item>
                      <Item value="accion nueva venta" onSelect={() => ejecutar(() => abrirDialogo({ tipo: "venta" }))}>
                        <Plus size={16} className="text-lila" /> {nuevo(config.entidades.ventas.genero, config.entidades.ventas.singular)}
                      </Item>
                      {MODULOS.map((m) => (
                        <Item key={m.id} value={`ir a ${m.titulo}`} onSelect={() => ejecutar(() => router.push(m.ruta))}>
                          <m.icono size={16} className="text-texto-2" /> Ir a {m.titulo}
                        </Item>
                      ))}
                    </Command.Group>
                    {busqueda.trim().length > 0 &&
                      grupos.map((g) => (
                        <Command.Group key={g.tabla} heading={g.def.plural} className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2 [&_[cmdk-group-heading]]:text-[12px] [&_[cmdk-group-heading]]:text-texto-3">
                          {g.items.map((it) => (
                            <Item key={it.id} value={`${g.tabla} ${it.id} ${it.titulo} ${it.detalle}`} onSelect={() => ejecutar(() => abrirPanel(g.tabla as Tabla, it.id))}>
                              <span className="truncate">{it.titulo}</span>
                              {it.detalle && <span className="ml-auto text-[12px] text-texto-3 truncate max-w-[50%]">{it.detalle}</span>}
                            </Item>
                          ))}
                        </Command.Group>
                      ))}
                  </Command.List>
                </Command>
              </motion.div>
            </D.Content>
          </D.Portal>
        )}
      </AnimatePresence>
    </D.Root>
  );
}
