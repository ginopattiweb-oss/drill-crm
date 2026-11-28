import { Escritorio } from "@/componentes/os/Escritorio";

export default function LayoutSistema({ children }: { children: React.ReactNode }) {
  return <Escritorio>{children}</Escritorio>;
}
