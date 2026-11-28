/**
 * Verificación de punta a punta de la capa de datos contra la base real.
 * Crea registros de prueba, los edita, corre las acciones de negocio, confirma que llegan las
 * notificaciones en tiempo real y deja la base como estaba.
 * Uso: npm run verificar
 */
import "./_entorno";
import pg from "pg";
import { config } from "../src/config";
import { hoyISO, instanteDesdeLocal, sumarDias } from "../src/lib/fechas";
import { pool } from "../src/servidor/db";
import { crearRegistro, editarRegistro, eliminarRegistro, listarTodo, obtenerRegistro } from "../src/servidor/repositorio";
import { ACCIONES, dividirEnCuotas } from "../src/servidor/acciones";
import type { Cita, Pago } from "../src/tipos";

const ctx = { origen: "sistema" as const };
let fallas = 0;
const ok = (cond: boolean, msg: string) => {
  console.log(`${cond ? "  ok " : "  FALLA"}  ${msg}`);
  if (!cond) fallas++;
};

async function main() {
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL!;
  const oyente = new pg.Client({ connectionString: url, ssl: /localhost/.test(url) ? false : { rejectUnauthorized: true } });
  await oyente.connect();
  const avisos: { tabla: string; op: string }[] = [];
  oyente.on("notification", (m) => avisos.push(JSON.parse(m.payload!)));
  await oyente.query("listen crm_cambios");

  console.log("\nLectura");
  const todo = await listarTodo();
  ok(todo.leads.length > 0 && todo.equipo.length > 0, `listarTodo: ${Object.entries(todo).map(([t, r]) => `${t}=${r.length}`).join(", ")}`);

  console.log("\nCrear, editar y eliminar");
  const etapa0 = config.pipeline.etapas[0].id;
  const lead = await crearRegistro(ctx, "leads", { nombre: "Prueba Verificación", etapa: etapa0, email: "prueba@verificacion.com" });
  ok(Boolean(lead.id), "crear lead");
  const editado = await editarRegistro(ctx, "leads", lead.id, { interes: 4, notas: "editado por verificar" });
  ok(editado.interes === 4, "editar lead");
  try {
    await editarRegistro(ctx, "leads", lead.id, { email: "no-es-email" });
    ok(false, "rechazar email inválido");
  } catch {
    ok(true, "rechazar email inválido (validación Zod)");
  }

  console.log("\nAcciones de negocio");
  const cierre = todo.equipo.find((m) => m.rol === "cierre")!;
  const conv = await ACCIONES.convertirLeadEnCliente.ejecutar(ctx, { leadId: lead.id, monto: 1000, cuotas: 3, responsableId: cierre.id });
  ok(conv.pagos.length === 3 && conv.lead.etapa === config.pipeline.etapas.find((e) => e.tipo === "ganada")!.id, "convertirLeadEnCliente crea cliente, venta y 3 cuotas");
  ok(Math.abs(conv.pagos.reduce((a, p) => a + p.monto, 0) - 1000) < 0.001, "las cuotas suman el total");
  ok(JSON.stringify(dividirEnCuotas(100, 3)) === JSON.stringify([33.34, 33.33, 33.33]), "división de cuotas con centavos");
  ok(conv.pagos[1].vencimiento === sumarDias(hoyISO(), config.ventas.diasEntreCuotas), "segunda cuota vence a los N días");

  for (const p of conv.pagos) await ACCIONES.registrarPago.ejecutar(ctx, { pagoId: p.id, metodo: config.ventas.metodosPago[0] });
  const venta = await obtenerRegistro("ventas", conv.venta.id);
  ok(venta?.estado === "Pagada", "registrarPago: al pagar la última cuota la venta pasa a Pagada");

  const inicio = instanteDesdeLocal(sumarDias(hoyISO(), 30), "10:00");
  const cita = (await ACCIONES.agendarCita.ejecutar(ctx, { leadId: lead.id, responsableId: cierre.id, inicio })) as Cita;
  ok(cita.estado === "Agendada", "agendarCita");
  try {
    await ACCIONES.agendarCita.ejecutar(ctx, { leadId: lead.id, responsableId: cierre.id, inicio: instanteDesdeLocal(sumarDias(hoyISO(), 30), "10:15") });
    ok(false, "detectar superposición de horario");
  } catch {
    ok(true, "agendarCita rechaza horario superpuesto");
  }
  const re = await ACCIONES.reagendarCita.ejecutar(ctx, { citaId: cita.id, inicio: instanteDesdeLocal(sumarDias(hoyISO(), 31), "11:00") });
  ok(re.inicio !== cita.inicio, "reagendarCita");
  const cerrada = await ACCIONES.cerrarCita.ejecutar(ctx, { citaId: cita.id, estado: "Realizada", resultado: config.citas.resultados[0] });
  ok(cerrada.cita.estado === "Realizada" && cerrada.lead?.ultimoContacto === hoyISO(), "cerrarCita actualiza el último contacto");

  console.log("\nTiempo real y actividad");
  await new Promise((r) => setTimeout(r, 300));
  ok(avisos.length >= 8, `llegaron ${avisos.length} notificaciones por LISTEN/NOTIFY`);
  const act = await pool().query("select origen, count(*)::int n from actividad where registro_id = $1 group by origen", [lead.id]);
  ok(act.rows.some((r) => r.origen === "sistema"), "la actividad queda registrada con origen 'sistema'");

  // Cambio "externo": como si alguien editara directo en la consola de Neon.
  avisos.length = 0;
  await pool().query("update leads set notas = 'editado desde afuera' where id = $1", [lead.id]);
  await new Promise((r) => setTimeout(r, 300));
  const ext = await pool().query("select origen from actividad where registro_id = $1 order by id desc limit 1", [lead.id]);
  ok(avisos.length === 1 && ext.rows[0]?.origen === "externo", "un cambio hecho fuera del CRM llega y queda como 'externo'");

  console.log("\nLimpieza");
  await eliminarRegistro(ctx, "clientes", conv.cliente.id);
  await pool().query("delete from ventas where id = $1", [conv.venta.id]);
  await eliminarRegistro(ctx, "citas", cita.id);
  await eliminarRegistro(ctx, "leads", lead.id);
  await pool().query("delete from actividad where registro_id in ($1,$2,$3,$4)", [lead.id, conv.cliente.id, conv.venta.id, cita.id]);
  await pool().query("delete from actividad where registro_id = any($1::uuid[])", [conv.pagos.map((p: Pago) => p.id)]);
  ok((await obtenerRegistro("leads", lead.id)) === null, "registros de prueba eliminados");

  await oyente.end();
  await pool().end();
  console.log(fallas ? `\n${fallas} verificación(es) fallaron.\n` : "\nTodo verificado.\n");
  process.exit(fallas ? 1 : 0);
}

main().catch((e) => {
  console.error("Error:", (e as Error).message);
  process.exit(1);
});
