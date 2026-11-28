import { elegir, type Preset } from "./tipos";

const preset: Preset = {
  config: {
    rubro: "clinica",
    marca: {
      nombreSistema: "Lumen OS",
      negocio: "Clínica Lumen",
      descripcion: "Consultorio de odontología estética y tratamientos de ortodoncia",
    },
    region: { locale: "es-AR", zonaHoraria: "America/Argentina/Buenos_Aires", moneda: { codigo: "USD", simbolo: "US$" } },
    entidades: {
      leads: { singular: "Consulta", plural: "Consultas", genero: "f" },
      citas: { singular: "Turno", plural: "Turnos", genero: "m" },
      clientes: { singular: "Paciente", plural: "Pacientes", genero: "m" },
      ventas: { singular: "Plan de tratamiento", plural: "Planes", genero: "m" },
      pagos: { singular: "Cuota", plural: "Cuotas", genero: "f" },
      catalogo: { singular: "Tratamiento", plural: "Tratamientos", genero: "m" },
      equipo: { singular: "Profesional", plural: "Equipo", genero: "m" },
    },
    pipeline: {
      etapas: [
        { id: "nueva", nombre: "Nueva consulta", tipo: "abierta" },
        { id: "contactada", nombre: "Contactada", tipo: "abierta" },
        { id: "evaluacion", nombre: "Evaluación agendada", tipo: "abierta" },
        { id: "presupuesto", nombre: "Presupuesto enviado", tipo: "abierta" },
        { id: "aceptado", nombre: "Aceptó tratamiento", tipo: "ganada" },
        { id: "descartada", nombre: "Descartada", tipo: "perdida" },
      ],
      fuentes: ["Instagram", "Google", "Recomendación de paciente", "Obra social", "WhatsApp"],
      diasAlertaContacto: 3,
    },
    citas: {
      duracionMinutos: 30,
      horaInicio: 8,
      horaFin: 20,
      resultados: ["Aceptó presupuesto", "Lo va a pensar", "Necesita estudios", "No avanza"],
      presencial: true,
    },
    clientes: {
      estados: ["En tratamiento", "En control", "Alta", "Pausado"],
      etiquetaProgreso: "Avance del tratamiento",
    },
    ventas: {
      metodosPago: ["Tarjeta", "Transferencia", "Efectivo", "Mercado Pago"],
      planesCuotas: [1, 3, 6, 12],
      diasEntreCuotas: 30,
    },
    roles: { cierre: "Odontólogo", prospeccion: "Recepción", seguimiento: "Coordinación" },
    camposExtra: {
      leads: [
        { clave: "motivo", etiqueta: "Motivo de consulta", tipo: "texto", destacado: true },
        { clave: "obraSocial", etiqueta: "Obra social", tipo: "seleccion", opciones: ["Particular", "OSDE", "Swiss Medical", "Galeno", "Otra"] },
        { clave: "urgencia", etiqueta: "Urgencia", tipo: "seleccion", opciones: ["Baja", "Media", "Alta"], destacado: true },
      ],
      clientes: [
        { clave: "fechaNacimiento", etiqueta: "Fecha de nacimiento", tipo: "fecha" },
        { clave: "dni", etiqueta: "DNI", tipo: "texto" },
        { clave: "alergias", etiqueta: "Alergias o antecedentes", tipo: "textoLargo" },
        { clave: "proximoControl", etiqueta: "Próximo control", tipo: "fecha" },
      ],
      catalogo: [{ clave: "sesiones", etiqueta: "Sesiones estimadas", tipo: "numero" }],
    },
    modulosOcultos: [],
  },
  semilla: {
    catalogo: [
      { nombre: "Ortodoncia invisible", precio: 2400, descripcion: "Alineadores transparentes, plan completo", extra: { sesiones: 12 } },
      { nombre: "Implante dental", precio: 1100, descripcion: "Implante con corona de porcelana", extra: { sesiones: 4 } },
      { nombre: "Diseño de sonrisa", precio: 3200, descripcion: "Carillas de porcelana en el sector anterior", extra: { sesiones: 5 } },
      { nombre: "Blanqueamiento", precio: 280, descripcion: "Blanqueamiento LED en consultorio", extra: { sesiones: 1 } },
    ],
    equipo: [
      { nombre: "Dra. Paula Arce", rol: "cierre" },
      { nombre: "Dr. Esteban Mora", rol: "cierre" },
      { nombre: "Noelia Castro", rol: "prospeccion" },
      { nombre: "Inés Barrera", rol: "seguimiento" },
    ],
    nombres: [
      "Carolina Paz", "Joaquín Ledesma", "Valentina Sosa", "Federico Ibarra", "Camila Quiroga", "Nicolás Funes",
      "Julieta Ferrari", "Matías Correa", "Agustina Vera", "Santiago Molina", "Rocío Herrera", "Bruno Castaño",
      "Florencia Godoy", "Ignacio Peralta", "Milagros Ojeda", "Ramiro Acosta", "Paula Domínguez", "Gonzalo Rey",
      "Lara Navarro", "Diego Suárez", "Micaela Ponce", "Andrés Toledo", "Victoria Luna", "Facundo Ruiz",
      "Antonella Gil", "Emiliano Roldán", "Brenda Ortiz", "Lautaro Bravo", "Pilar Cabrera", "Marcos Villalba",
    ],
    tituloCita: (lead, cat) => `${cat}: ${lead}`,
    extras: {
      leads: () => ({
        motivo: elegir(["Quiere alinear los dientes", "Le falta una pieza", "Mejorar la sonrisa", "Dolor al masticar"]),
        obraSocial: elegir(["Particular", "OSDE", "Swiss Medical", "Galeno"]),
        urgencia: elegir(["Baja", "Media", "Media", "Alta"]),
      }),
      clientes: () => ({ dni: String(20000000 + Math.floor(Math.random() * 25000000)) }),
    },
  },
};

export default preset;
