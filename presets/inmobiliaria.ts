import { elegir, type Preset } from "./tipos";

const zonas = ["Palermo", "Belgrano", "Núñez", "Caballito", "Recoleta", "Villa Urquiza"];

const preset: Preset = {
  config: {
    rubro: "inmobiliaria",
    marca: {
      nombreSistema: "Casa Norte OS",
      negocio: "Casa Norte Propiedades",
      descripcion: "Inmobiliaria de venta y alquiler de propiedades residenciales",
    },
    region: { locale: "es-AR", zonaHoraria: "America/Argentina/Buenos_Aires", moneda: { codigo: "USD", simbolo: "US$" } },
    entidades: {
      leads: { singular: "Interesado", plural: "Interesados", genero: "m" },
      citas: { singular: "Visita", plural: "Visitas", genero: "f" },
      clientes: { singular: "Cliente", plural: "Clientes", genero: "m" },
      ventas: { singular: "Operación", plural: "Operaciones", genero: "f" },
      pagos: { singular: "Cobro", plural: "Cobros", genero: "m" },
      catalogo: { singular: "Propiedad", plural: "Propiedades", genero: "f" },
      equipo: { singular: "Integrante", plural: "Equipo", genero: "m" },
    },
    pipeline: {
      etapas: [
        { id: "nuevo", nombre: "Nuevo", tipo: "abierta" },
        { id: "contactado", nombre: "Contactado", tipo: "abierta" },
        { id: "visita", nombre: "Visita agendada", tipo: "abierta" },
        { id: "negociacion", nombre: "Negociación", tipo: "abierta" },
        { id: "ganado", nombre: "Reservado", tipo: "ganada" },
        { id: "perdido", nombre: "Perdido", tipo: "perdida" },
      ],
      fuentes: ["Zonaprop", "Instagram", "Cartel en propiedad", "Referido", "Sitio web", "WhatsApp"],
      diasAlertaContacto: 5,
    },
    citas: {
      duracionMinutos: 45,
      horaInicio: 9,
      horaFin: 19,
      resultados: ["Le interesó", "Quiere ver otras opciones", "Hizo oferta", "No le interesó"],
      presencial: true,
    },
    clientes: {
      estados: ["Reserva", "Boleto firmado", "Escriturado", "Alquiler vigente"],
      etiquetaProgreso: "Avance de la operación",
    },
    ventas: {
      metodosPago: ["Transferencia", "Efectivo", "Cheque"],
      planesCuotas: [1, 2, 3],
      diasEntreCuotas: 30,
    },
    roles: { cierre: "Asesor", prospeccion: "Captador", seguimiento: "Postventa" },
    camposExtra: {
      leads: [
        { clave: "presupuesto", etiqueta: "Presupuesto", tipo: "moneda", destacado: true },
        { clave: "operacion", etiqueta: "Busca", tipo: "seleccion", opciones: ["Comprar", "Alquilar"], destacado: true },
        { clave: "zonaBuscada", etiqueta: "Zona buscada", tipo: "seleccion", opciones: zonas },
        { clave: "ambientes", etiqueta: "Ambientes", tipo: "numero" },
      ],
      catalogo: [
        { clave: "direccion", etiqueta: "Dirección", tipo: "texto" },
        { clave: "zona", etiqueta: "Zona", tipo: "seleccion", opciones: zonas },
        { clave: "operacion", etiqueta: "Operación", tipo: "seleccion", opciones: ["Venta", "Alquiler"] },
        { clave: "ambientes", etiqueta: "Ambientes", tipo: "numero" },
        { clave: "metros", etiqueta: "Metros cuadrados", tipo: "numero" },
      ],
    },
    modulosOcultos: [],
  },
  semilla: {
    catalogo: [
      { nombre: "PH en Palermo Soho", precio: 4800, descripcion: "3 ambientes con terraza propia", extra: { direccion: "Gurruchaga 1650", zona: "Palermo", operacion: "Venta", ambientes: 3, metros: 92 } },
      { nombre: "Departamento en Belgrano R", precio: 3600, descripcion: "2 ambientes luminoso con balcón", extra: { direccion: "Echeverría 2900", zona: "Belgrano", operacion: "Venta", ambientes: 2, metros: 58 } },
      { nombre: "Casa en Villa Urquiza", precio: 6200, descripcion: "4 ambientes con jardín y cochera", extra: { direccion: "Bauness 2400", zona: "Villa Urquiza", operacion: "Venta", ambientes: 4, metros: 160 } },
      { nombre: "Monoambiente en Recoleta", precio: 1900, descripcion: "Ideal inversión, a metros de Santa Fe", extra: { direccion: "Junín 1200", zona: "Recoleta", operacion: "Alquiler", ambientes: 1, metros: 34 } },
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
    tituloCita: (lead, cat) => `Visita ${cat} con ${lead.split(" ")[0]}`,
    extras: {
      leads: () => ({
        presupuesto: elegir([90000, 120000, 150000, 210000, 320000]),
        operacion: elegir(["Comprar", "Comprar", "Alquilar"]),
        zonaBuscada: elegir(zonas),
        ambientes: elegir([1, 2, 3, 4]),
      }),
    },
  },
};

export default preset;
