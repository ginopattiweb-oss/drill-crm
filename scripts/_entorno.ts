/** Carga .env.local (o .env) para los scripts de terminal. */
import { existsSync } from "node:fs";

for (const f of [".env.local", ".env"]) {
  if (existsSync(f)) {
    process.loadEnvFile(f);
    break;
  }
}
if (!process.env.DATABASE_URL) {
  console.error("\nFalta DATABASE_URL. Copiá .env.example a .env.local y pegá la cadena de conexión de Neon (docs/neon.md).\n");
  process.exit(1);
}
