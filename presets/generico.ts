import type { Preset } from "./tipos";

const preset: Preset = {
  config: {
    rubro: "generico",
    marca: {
      nombreSistema: "Núcleo OS",
      negocio: "Mi Negocio",
      descripcion: "Empresa de servicios profesionales",
    },
    region: { locale: "es-AR", zonaHoraria: "America/Argentina/Buenos_Aires", moneda: { codigo: "USD", simbolo: "US$" } },
    entidades: {
      leads: { singular: "Lead", plural: "Leads", genero: "m" },
      citas: { singular: "Reunión", plural: "Reuniones", genero: "f" },
      clientes: { singular: "Cliente", plural: "Clientes", genero: "m" },
      ventas: { singular: "Venta", plural: "Ventas", genero: "f" },
      pagos: { singular: "Cuota", plural: "Cuotas", genero: "f" },
      catalogo: { singular: "Producto", plural: "Productos", genero: "m" },
      equipo: { singular: "Integrante", plural: "Equipo", genero: "m" },
    },
    pipeline: {
      etapas: [
        { id: "nuevo", nombre: "Nuevo", tipo: "abierta" },
        { id: "contactado", nombre: "Contactado", tipo: "abierta" },
        { id: "reunion", nombre: "Reunión agendada", tipo: "abierta" },
        { id: "propuesta", nombre: "Propuesta", tipo: "abierta" },
        { id: "ganado", nombre: "Ganado", tipo: "ganada" },
        { id: "perdido", nombre: "Perdido", tipo: "perdida" },
      ],
      fuentes: ["Instagram", "Referido", "Sitio web", "WhatsApp", "Anuncios"],
      diasAlertaContacto: 7,
    },
    citas: {
      duracionMinutos: 45,
      horaInicio: 9,
      horaFin: 19,
      resultados: ["Interesado", "Seguimiento", "Cerró", "No interesado"],
      presencial: false,
    },
    clientes: {
      estados: ["Activo", "En pausa", "Finalizado"],
      etiquetaProgreso: "Avance",
    },
    ventas: {
      metodosPago: ["Transferencia", "Tarjeta", "Efectivo"],
      planesCuotas: [1, 3, 6],
      diasEntreCuotas: 30,
    },
    roles: { cierre: "Vendedor", prospeccion: "Prospector", seguimiento: "Atención al cliente" },
    camposExtra: {},
    modulosOcultos: [],
  },
  semilla: {
    catalogo: [
      { nombre: "Plan Inicial", precio: 500, descripcion: "Servicio base" },
      { nombre: "Plan Profesional", precio: 1500, descripcion: "Servicio completo con seguimiento" },
      { nombre: "Plan Premium", precio: 3000, descripcion: "Servicio a medida con prioridad" },
    ],
    equipo: [
      { nombre: "Martina Ríos", rol: "cierre" },
      { nombre: "Tomás Aguirre", rol: "cierre" },
      { nombre: "Lucía Benítez", rol: "prospeccion" },
      { nombre: "Sofía Medina", rol: "seguimiento" },
    ],
    nombres: [
      "Carolina Paz", "Joaquín Ledesma", "Valentina Sosa", "Federico Ibarra", "Camila Quiroga", "Nicolás Funes",
      "Julieta Ferrari", "Matías Correa", "Agustina Vera", "Santiago Molina", "Rocío Herrera", "Bruno Castaño",
      "Florencia Godoy", "Ignacio Peralta", "Milagros Ojeda", "Ramiro Acosta", "Paula Domínguez", "Gonzalo Rey",
      "Lara Navarro", "Diego Suárez", "Micaela Ponce", "Andrés Toledo", "Victoria Luna", "Facundo Ruiz",
      "Antonella Gil", "Emiliano Roldán", "Brenda Ortiz", "Lautaro Bravo", "Pilar Cabrera", "Marcos Villalba",
    ],
    tituloCita: (lead, cat) => `${cat} con ${lead}`,
  },
};

export default preset;
