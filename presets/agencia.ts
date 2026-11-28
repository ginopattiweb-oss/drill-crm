import { elegir, type Preset } from "./tipos";

const preset: Preset = {
  config: {
    rubro: "agencia",
    marca: {
      nombreSistema: "Pulso OS",
      negocio: "Pulso Estudio",
      descripcion: "Agencia de marketing digital, contenido y desarrollo web",
    },
    region: { locale: "es-AR", zonaHoraria: "America/Argentina/Buenos_Aires", moneda: { codigo: "USD", simbolo: "US$" } },
    entidades: {
      leads: { singular: "Prospecto", plural: "Prospectos", genero: "m" },
      citas: { singular: "Reunión", plural: "Reuniones", genero: "f" },
      clientes: { singular: "Cuenta", plural: "Cuentas", genero: "f" },
      ventas: { singular: "Contrato", plural: "Contratos", genero: "m" },
      pagos: { singular: "Factura", plural: "Facturas", genero: "f" },
      catalogo: { singular: "Servicio", plural: "Servicios", genero: "m" },
      equipo: { singular: "Integrante", plural: "Equipo", genero: "m" },
    },
    pipeline: {
      etapas: [
        { id: "nuevo", nombre: "Nuevo", tipo: "abierta" },
        { id: "descubrimiento", nombre: "Llamada de descubrimiento", tipo: "abierta" },
        { id: "propuesta", nombre: "Propuesta enviada", tipo: "abierta" },
        { id: "negociacion", nombre: "Negociación", tipo: "abierta" },
        { id: "ganado", nombre: "Ganado", tipo: "ganada" },
        { id: "perdido", nombre: "Perdido", tipo: "perdida" },
      ],
      fuentes: ["LinkedIn", "Referido", "Sitio web", "Instagram", "Evento", "Outbound"],
      diasAlertaContacto: 7,
    },
    citas: {
      duracionMinutos: 45,
      horaInicio: 9,
      horaFin: 19,
      resultados: ["Pidió propuesta", "Segunda reunión", "Cerró", "No es buen fit"],
      presencial: false,
    },
    clientes: {
      estados: ["Onboarding", "Activa", "En pausa", "Finalizada"],
      etiquetaProgreso: "Avance del proyecto",
    },
    ventas: {
      metodosPago: ["Transferencia", "Tarjeta", "Stripe", "Wise"],
      planesCuotas: [1, 2, 3, 6],
      diasEntreCuotas: 30,
    },
    roles: { cierre: "Ejecutivo comercial", prospeccion: "SDR", seguimiento: "Account manager" },
    camposExtra: {
      leads: [
        { clave: "empresa", etiqueta: "Empresa", tipo: "texto", destacado: true },
        { clave: "sitioWeb", etiqueta: "Sitio web", tipo: "url" },
        { clave: "presupuestoMensual", etiqueta: "Presupuesto mensual", tipo: "moneda", destacado: true },
      ],
      clientes: [
        { clave: "sitioWeb", etiqueta: "Sitio web", tipo: "url" },
        { clave: "renovacion", etiqueta: "Fecha de renovación", tipo: "fecha" },
      ],
    },
    modulosOcultos: [],
  },
  semilla: {
    catalogo: [
      { nombre: "Gestión de redes", precio: 900, descripcion: "Estrategia, contenido y pauta mensual" },
      { nombre: "Sitio web a medida", precio: 3500, descripcion: "Diseño y desarrollo de sitio institucional" },
      { nombre: "Campañas de performance", precio: 1500, descripcion: "Meta y Google Ads con reporte semanal" },
      { nombre: "Branding completo", precio: 2800, descripcion: "Identidad visual y manual de marca" },
    ],
    equipo: [
      { nombre: "Martina Ríos", rol: "cierre" },
      { nombre: "Tomás Aguirre", rol: "cierre" },
      { nombre: "Lucía Benítez", rol: "prospeccion" },
      { nombre: "Sofía Medina", rol: "seguimiento" },
    ],
    nombres: [
      "Verde Café", "Estudio Norte", "Bodega Altamira", "Hotel Mirador", "Kinetic Gym", "Nube Software",
      "Óptica Visión", "Pampa Foods", "Raíz Arquitectura", "Delta Logística", "Lumbre Velas", "Faro Seguros",
      "Ciclo Bikes", "Molino Panadería", "Brío Coworking", "Sur Viajes", "Tinta Editorial", "Origen Cosmética",
      "Atrio Muebles", "Vértice Legal", "Cauce Energía", "Puerto Vinos", "Nido Deco", "Marea Surf",
      "Fuego Parrilla", "Ancla Náutica", "Lienzo Arte", "Huerta Orgánica", "Prisma Óptica", "Trama Textil",
    ],
    tituloCita: (lead, cat) => `${lead}: ${cat}`,
    extras: {
      leads: () => ({
        presupuestoMensual: elegir([600, 900, 1500, 2500, 4000]),
      }),
    },
  },
};

export default preset;
