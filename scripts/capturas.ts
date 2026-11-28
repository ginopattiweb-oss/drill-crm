/**
 * Capturas de todos los módulos en 390, 768 y 1440 px, más el arranque, el panel de registro y la paleta.
 * Requiere el servidor corriendo (npm run dev o npm run demo) y ADMIN_EMAIL / ADMIN_PASSWORD en .env.local.
 * Si es la primera vez: npx playwright install chromium
 * Uso: npm run capturas            (guarda en ./capturas)
 *      URL=http://localhost:3001 npm run capturas
 */
import "./_entorno";
import { mkdirSync } from "node:fs";
import { chromium, type Page } from "playwright";

const URL_BASE = process.env.URL ?? "http://localhost:3000";
const RUTAS = ["/", "/pipeline", "/agenda", "/clientes", "/finanzas", "/equipo", "/catalogo", "/base", "/sistema"];
const ANCHOS = [
  { ancho: 390, alto: 844, nombre: "movil" },
  { ancho: 768, alto: 1024, nombre: "tablet" },
  { ancho: 1440, alto: 900, nombre: "escritorio" },
];

async function ingresar(p: Page) {
  await p.goto(`${URL_BASE}/ingresar`);
  await p.fill("input[name=email]", process.env.ADMIN_EMAIL!);
  await p.fill("input[name=clave]", process.env.ADMIN_PASSWORD!);
  await p.click("button[type=submit]");
  await p.waitForURL(`${URL_BASE}/`);
}

async function main() {
  mkdirSync("capturas", { recursive: true });
  const navegador = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
  const problemas: string[] = [];
  for (const v of ANCHOS) {
    const ctx = await navegador.newContext({ viewport: { width: v.ancho, height: v.alto }, deviceScaleFactor: 2 });
    const p = await ctx.newPage();
    p.on("pageerror", (e) => problemas.push(`[${v.nombre}] ${e.message}`));
    p.on("console", (m) => m.type() === "error" && problemas.push(`[${v.nombre}] ${m.text()}`));
    await ingresar(p);
    if (v.ancho === 1440) {
      await p.reload();
      await p.waitForTimeout(250);
      await p.screenshot({ path: "capturas/arranque.png" });
    }
    for (const r of RUTAS) {
      await p.goto(URL_BASE + r);
      await p.waitForTimeout(2600);
      const nombre = r === "/" ? "inicio" : r.slice(1);
      await p.screenshot({ path: `capturas/${nombre}-${v.nombre}.png` });
      const scroll = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      if (scroll) problemas.push(`[${v.nombre}] ${r} tiene scroll horizontal`);
    }
    // Panel de registro y paleta
    await p.goto(`${URL_BASE}/pipeline`);
    await p.waitForTimeout(2000);
    await p.locator("[data-reg^='leads-'] [role=button]").first().click();
    await p.waitForTimeout(900);
    await p.screenshot({ path: `capturas/panel-${v.nombre}.png` });
    await p.keyboard.press("Escape");
    await p.waitForTimeout(400);
    await p.keyboard.press("Control+k");
    await p.keyboard.type(process.env.BUSQUEDA ?? "a");
    await p.waitForTimeout(600);
    await p.screenshot({ path: `capturas/paleta-${v.nombre}.png` });
    await ctx.close();
  }
  await navegador.close();
  console.log("Capturas guardadas en ./capturas");
  if (problemas.length) {
    console.log("\nProblemas detectados:");
    for (const x of [...new Set(problemas)]) console.log("  - " + x);
    process.exit(1);
  }
}

main().catch((e) => {
  console.error((e as Error).message);
  process.exit(1);
});
