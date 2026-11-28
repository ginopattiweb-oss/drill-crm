/**
 * Escribe crm.config.ts a partir de un preset, como objeto literal editable.
 * Uso: npm run config:preset -- clinica
 *      npm run config:preset -- clinica --configurado   (marca la instalación como completada)
 * Después de esto, Claude ajusta los valores del archivo según la entrevista con el dueño del negocio.
 */
import { existsSync, writeFileSync } from "node:fs";

const rubro = process.argv[2];
const configurado = process.argv.includes("--configurado");
if (!rubro || !existsSync(`presets/${rubro}.ts`)) {
  console.error("Indicá un preset existente: inmobiliaria, clinica, agencia, generico (o uno creado en /presets).");
  process.exit(1);
}

async function main() {
  const mod = await import(`../presets/${rubro}`);
  const preset = (mod.default ?? mod) as { config: unknown };
  const cuerpo = JSON.stringify(preset.config, null, 2).replace(/"([a-zA-Z_][a-zA-Z0-9_]*)":/g, "$1:");
  const archivo = `/**
 * Configuración del negocio.
 *
 * Generada desde el preset "${rubro}" y ajustada durante la instalación guiada (skill \`instalar\`).
 * Contrato completo: src/config/tipos.ts. Guía: docs/configuracion.md.
 * Después de cada cambio, correr: npm run config:validar
 */
import { definirConfig } from "./src/config/tipos";

export const CONFIGURADO = ${configurado};
export const PRESET_ORIGEN = "${rubro}";

export default definirConfig(${cuerpo});
`;
  writeFileSync("crm.config.ts", archivo);
  console.log(`crm.config.ts generado desde el preset "${rubro}".`);
}

void main();
