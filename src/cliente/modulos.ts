import {
  CalendarDays,
  Columns3,
  Database,
  House,
  Layers,
  Settings2,
  UsersRound,
  Contact,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { config } from "@/config";

export interface Modulo {
  id: string;
  ruta: string;
  titulo: string;
  icono: LucideIcon;
  /** Aparece en la barra inferior del celular. */
  principal?: boolean;
}

const todos: Modulo[] = [
  { id: "inicio", ruta: "/", titulo: "Inicio", icono: House, principal: true },
  { id: "pipeline", ruta: "/pipeline", titulo: "Pipeline", icono: Columns3, principal: true },
  { id: "agenda", ruta: "/agenda", titulo: config.entidades.citas.plural, icono: CalendarDays, principal: true },
  { id: "clientes", ruta: "/clientes", titulo: config.entidades.clientes.plural, icono: Contact, principal: true },
  { id: "finanzas", ruta: "/finanzas", titulo: "Finanzas", icono: Wallet, principal: true },
  { id: "equipo", ruta: "/equipo", titulo: config.entidades.equipo.plural, icono: UsersRound },
  { id: "catalogo", ruta: "/catalogo", titulo: config.entidades.catalogo.plural, icono: Layers },
  { id: "base", ruta: "/base", titulo: "Base", icono: Database },
  { id: "sistema", ruta: "/sistema", titulo: "Sistema", icono: Settings2 },
];

export const MODULOS = todos.filter((m) => !(config.modulosOcultos as string[]).includes(m.id));

export function moduloDeRuta(ruta: string): Modulo {
  return MODULOS.find((m) => (m.ruta === "/" ? ruta === "/" : ruta.startsWith(m.ruta))) ?? MODULOS[0];
}
