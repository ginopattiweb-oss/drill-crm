/**
 * Valida crm.config.ts contra el contrato (src/config/tipos.ts) y reglas de negocio.
 * Claude lo corre después de cada cambio de configuración. Uso: npm run config:validar
 */
import entrada from "../crm.config";
import { configSchema, TABLAS } from "../src/config/tipos";
import { construirEsquema } from "../src/config/esquema";

const errores: string[] = [];
const r = configSchema.safeParse(entrada);
if (!r.success) {
  for (const i of r.error.issues) errores.push(`${i.path.join(".")}: ${i.message}`);
} else {
  const cfg = r.data;
  const etapas = cfg.pipeline.etapas;
  if (etapas.filter((e) => e.tipo === "ganada").length !== 1) errores.push("pipeline.etapas: tiene que haber exactamente una etapa de tipo 'ganada'.");
  if (etapas.filter((e) => e.tipo === "perdida").length > 1) errores.push("pipeline.etapas: como máximo una etapa de tipo 'perdida'.");
  if (new Set(etapas.map((e) => e.id)).size !== etapas.length) errores.push("pipeline.etapas: hay ids repetidos.");
  if (cfg.citas.horaFin <= cfg.citas.horaInicio) errores.push("citas.horaFin tiene que ser mayor que citas.horaInicio.");
  const esquema = construirEsquema(cfg);
  const nucleo = construirEsquema({ ...cfg, camposExtra: {} });
  for (const t of TABLAS) {
    const claves = new Set<string>();
    for (const c of esquema[t].campos) {
      if (claves.has(c.clave)) {
        const choca = nucleo[t].campos.some((x) => x.clave === c.clave);
        errores.push(`camposExtra.${t}: la clave "${c.clave}" ${choca ? "ya es un campo núcleo" : "está repetida"}. Usá otra.`);
      }
      claves.add(c.clave);
      if ((c.tipo === "seleccion" || c.tipo === "multiple") && c.extra && !c.opciones?.length)
        errores.push(`camposExtra.${t}.${c.clave}: un campo de selección necesita opciones.`);
    }
  }
}

if (errores.length) {
  console.error("\nLa configuración tiene problemas:\n");
  for (const e of errores) console.error("  - " + e);
  console.error("");
  process.exit(1);
}
console.log("Configuración válida.");
