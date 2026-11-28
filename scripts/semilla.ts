/**
 * Carga datos de ejemplo realistas del rubro configurado y crea el usuario administrador.
 * Uso: npm run db:semilla            (solo si la base está vacía)
 *      npm run db:semilla -- --forzar (borra los datos y vuelve a cargar)
 *      npm run db:semilla -- --vacia  (no carga ejemplos: solo el administrador, para entregar al cliente)
 */
import "./_entorno";
import { existsSync } from "node:fs";
import { config } from "../src/config";
import { hashClave } from "../src/lib/firma";
import { hoyISO, instanteDesdeLocal, sumarDias } from "../src/lib/fechas";
import { pool, transaccion } from "../src/servidor/db";
import { insertar } from "../src/servidor/repositorio";
import type { Preset } from "../presets/tipos";

const forzar = process.argv.includes("--forzar");
const vacia = process.argv.includes("--vacia");
const azar = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
const elegir = <T,>(xs: readonly T[]) => xs[Math.floor(Math.random() * xs.length)];

async function cargarPreset(): Promise<Preset> {
  const ruta = `presets/${config.rubro}.ts`;
  const mod = existsSync(ruta) ? await import(`../presets/${config.rubro}`) : await import("../presets/generico");
  return (mod.default ?? mod) as Preset;
}

async function main() {
  const db = pool();
  const hay = await db.query("select count(*)::int as n from leads");
  if (hay.rows[0].n > 0 && !forzar) {
    console.log("La base ya tiene datos. Usá --forzar para borrarlos y volver a cargar.");
    await db.end();
    return;
  }
  const email = process.env.ADMIN_EMAIL;
  const clave = process.env.ADMIN_PASSWORD;
  if (!email || !clave || clave.length < 8) {
    console.error("Definí ADMIN_EMAIL y ADMIN_PASSWORD (8 caracteres o más) en .env.local antes de cargar la semilla.");
    process.exit(1);
  }

  const preset = await cargarPreset();
  const s = preset.semilla;
  const hoy = hoyISO();

  await transaccion({ origen: "sistema" }, async (c) => {
    await c.query("truncate actividad, adjuntos, pagos, ventas, citas, clientes, leads, catalogo, equipo restart identity cascade");

    const admin = await insertar(c, "equipo", { nombre: "Administración", rol: "admin", email, activo: true });
    await c.query("update equipo set clave_hash = $1 where id = $2", [hashClave(clave), admin.id]);
    if (vacia) return;

    const equipo = [];
    for (const m of s.equipo) {
      const correo = `${m.nombre.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z]+/g, ".").replace(/^\.|\.$/g, "")}@demo.local`;
      equipo.push({ ...(await insertar(c, "equipo", { nombre: m.nombre, rol: m.rol, email: correo, activo: true })), rolSemilla: m.rol });
    }
    const cierre = equipo.filter((m) => m.rolSemilla === "cierre");
    const prospeccion = equipo.filter((m) => m.rolSemilla === "prospeccion");
    const seguimiento = equipo.filter((m) => m.rolSemilla === "seguimiento");

    const catalogo = [];
    for (const it of s.catalogo) {
      catalogo.push(await insertar(c, "catalogo", { nombre: it.nombre, precio: it.precio, descripcion: it.descripcion, activo: true, ...(it.extra ?? {}) }));
    }

    const etapas = config.pipeline.etapas;
    const abiertas = etapas.filter((e) => e.tipo === "abierta");
    const ganada = etapas.find((e) => e.tipo === "ganada")!;
    const perdida = etapas.find((e) => e.tipo === "perdida");
    const extrasLead = s.extras?.leads;

    // Reparto: 10 ganados repartidos en 6 meses, 4 perdidos, el resto en etapas abiertas.
    const nombres = [...s.nombres].sort(() => Math.random() - 0.5);
    const ocupado = new Map<string, Set<string>>(); // responsable -> horarios tomados
    const slot = (resp: string, fecha: string, hora: number) => {
      const k = `${fecha}T${hora}`;
      const set = ocupado.get(resp) ?? new Set();
      if (set.has(k)) return false;
      set.add(k);
      ocupado.set(resp, set);
      return true;
    };
    const horaLibre = (resp: string, fecha: string) => {
      for (let i = 0; i < 20; i++) {
        const h = azar(config.citas.horaInicio, config.citas.horaFin - 1);
        if (slot(resp, fecha, h)) return h;
      }
      return null;
    };

    let ganados = 0;
    for (let i = 0; i < nombres.length; i++) {
      const nombre = nombres[i];
      let etapa = abiertas[i % abiertas.length].id;
      if (i < 10) etapa = ganada.id;
      else if (i < 14 && perdida) etapa = perdida.id;
      const diasAtras = i < 10 ? 2 + (9 - i) * 17 : azar(0, 60);
      const item = elegir(catalogo);
      const resp = elegir(cierre.length ? cierre : equipo);
      const lead = await insertar(c, "leads", {
        nombre,
        etapa,
        email: `${nombre.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z]+/g, ".")}@correo.com`,
        telefono: `+54 9 11 ${azar(4000, 6999)}-${azar(1000, 9999)}`,
        fuente: elegir(config.pipeline.fuentes),
        interes: azar(2, 5),
        catalogoId: item.id,
        responsableId: prospeccion.length && Math.random() < 0.4 ? elegir(prospeccion).id : resp.id,
        ultimoContacto: sumarDias(hoy, -azar(0, i < 14 ? 3 : 12)),
        ...(extrasLead ? extrasLead() : {}),
      });
      await c.query("update leads set creado = $1 where id = $2", [instanteDesdeLocal(sumarDias(hoy, -diasAtras - 7), "10:00"), lead.id]);

      const etapaIdx = etapas.findIndex((e) => e.id === etapa);
      // Cita pasada para leads avanzados
      if (etapaIdx >= 2 || etapa === ganada.id || (perdida && etapa === perdida.id)) {
        const f = sumarDias(hoy, -Math.max(1, diasAtras));
        const h = horaLibre(resp.id, f);
        if (h !== null)
          await insertar(c, "citas", {
            titulo: s.tituloCita(nombre, item.nombre as string),
            inicio: instanteDesdeLocal(f, `${h}:00`),
            duracionMin: config.citas.duracionMinutos,
            estado: Math.random() < 0.85 ? "Realizada" : "No asistió",
            resultado: elegir(config.citas.resultados),
            leadId: lead.id,
            responsableId: resp.id,
            link: config.citas.presencial ? ((item.direccion as string) ?? "Oficina") : `https://meet.google.com/${Math.random().toString(36).slice(2, 5)}-demo`,
          });
      }
      // Citas próximas: algunas hoy, otras durante la semana
      if (etapa !== ganada.id && etapa !== perdida?.id && etapaIdx >= 1) {
        const offset = i % 3 === 0 ? 0 : azar(1, 6);
        const f = sumarDias(hoy, offset);
        const h = horaLibre(resp.id, f);
        if (h !== null)
          await insertar(c, "citas", {
            titulo: s.tituloCita(nombre, item.nombre as string),
            inicio: instanteDesdeLocal(f, `${h}:${elegir(["00", "30"])}`),
            duracionMin: config.citas.duracionMinutos,
            estado: "Agendada",
            leadId: lead.id,
            responsableId: resp.id,
            link: config.citas.presencial ? ((item.direccion as string) ?? "Oficina") : `https://meet.google.com/${Math.random().toString(36).slice(2, 5)}-demo`,
          });
      }

      if (etapa === ganada.id) {
        ganados++;
        const fechaVenta = sumarDias(hoy, -diasAtras);
        const cliente = await insertar(c, "clientes", {
          nombre,
          email: lead.email,
          telefono: lead.telefono,
          catalogoId: item.id,
          responsableId: seguimiento.length ? elegir(seguimiento).id : null,
          estado: elegir(config.clientes.estados.slice(0, 2)),
          progreso: Math.min(100, Math.round((diasAtras / 180) * 100) + azar(0, 15)),
          fechaInicio: fechaVenta,
          ...(s.extras?.clientes ? s.extras.clientes() : {}),
        });
        await c.query("update clientes set lead_id = $1 where id = $2", [lead.id, cliente.id]);
        const planes = config.ventas.planesCuotas;
        const cuotas = ganados % 3 === 2 ? planes[planes.length - 1] : elegir(planes);
        const monto = Number(item.precio ?? 1000) * (Math.random() < 0.3 ? 1.2 : 1);
        const venta = await insertar(c, "ventas", {
          concepto: item.nombre as string,
          monto: Math.round(monto),
          estado: "Activa",
          fecha: fechaVenta,
          clienteId: cliente.id,
          catalogoId: item.id,
          responsableId: resp.id,
        });
        await c.query("update ventas set cuotas = $1 where id = $2", [cuotas, venta.id]);
        const base = Math.floor(Math.round(monto) / cuotas);
        let pagadas = 0;
        for (let k = 0; k < cuotas; k++) {
          const venc = sumarDias(fechaVenta, k * config.ventas.diasEntreCuotas);
          const pasado = venc < hoy;
          // Algunas cuotas vencidas sin pagar para que la cobranza tenga trabajo.
          const pagada = pasado && !(ganados % 3 === 2 && venc >= sumarDias(hoy, -75));
          if (pagada) pagadas++;
          await insertar(c, "pagos", {
            concepto: cuotas === 1 ? "Pago único" : `Cuota ${k + 1} de ${cuotas}`,
            monto: k === 0 ? Math.round(monto) - base * (cuotas - 1) : base,
            vencimiento: venc,
            estado: pagada ? "Pagado" : "Pendiente",
            fechaPago: pagada ? sumarDias(venc, azar(0, 3)) : null,
            metodo: pagada ? elegir(config.ventas.metodosPago) : null,
            numero: k + 1,
            ventaId: venta.id,
          });
        }
        if (pagadas === cuotas) await c.query("update ventas set estado = 'Pagada' where id = $1", [venta.id]);
      }
    }
    await c.query("truncate actividad restart identity");
  });

  const n = await db.query(
    "select (select count(*) from leads)::int l, (select count(*) from citas)::int c, (select count(*) from clientes)::int cl, (select count(*) from pagos)::int p",
  );
  const x = n.rows[0];
  console.log(`Semilla del rubro "${config.rubro}" cargada.`);
  console.log(`  ${x.l} ${config.entidades.leads.plural.toLowerCase()}, ${x.c} ${config.entidades.citas.plural.toLowerCase()}, ${x.cl} ${config.entidades.clientes.plural.toLowerCase()}, ${x.p} ${config.entidades.pagos.plural.toLowerCase()}.`);
  console.log(`  Ingresá con ${email} y la contraseña de ADMIN_PASSWORD.`);
  await db.end();
}

main().catch((e) => {
  console.error("Error al cargar la semilla:", (e as Error).message);
  process.exit(1);
});
