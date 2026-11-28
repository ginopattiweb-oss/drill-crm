import entrada, { CONFIGURADO } from "../../crm.config";
import { configSchema, type Config } from "./tipos";
import { construirEsquema, type Esquema } from "./esquema";

export const config: Config = configSchema.parse(entrada);
export const esquema: Esquema = construirEsquema(config);
export const configurado = CONFIGURADO;
export * from "./tipos";
export * from "./esquema";
