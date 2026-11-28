/**
 * Configuración del negocio.
 *
 * Generada desde el preset "generico" y ajustada durante la instalación guiada (skill `instalar`).
 * Contrato completo: src/config/tipos.ts. Guía: docs/configuracion.md.
 * Después de cada cambio, correr: npm run config:validar
 */
import { definirConfig } from "./src/config/tipos";

export const CONFIGURADO = false;
export const PRESET_ORIGEN = "generico";

export default definirConfig({
  rubro: "generico",
  marca: {
    nombreSistema: "Núcleo OS",
    negocio: "Mi Negocio",
    descripcion: "Empresa de servicios profesionales"
  },
  region: {
    locale: "es-AR",
    zonaHoraria: "America/Argentina/Buenos_Aires",
    moneda: {
      codigo: "USD",
      simbolo: "US$"
    }
  },
  entidades: {
    leads: {
      singular: "Lead",
      plural: "Leads",
      genero: "m"
    },
    citas: {
      singular: "Reunión",
      plural: "Reuniones",
      genero: "f"
    },
    clientes: {
      singular: "Cliente",
      plural: "Clientes",
      genero: "m"
    },
    ventas: {
      singular: "Venta",
      plural: "Ventas",
      genero: "f"
    },
    pagos: {
      singular: "Cuota",
      plural: "Cuotas",
      genero: "f"
    },
    catalogo: {
      singular: "Producto",
      plural: "Productos",
      genero: "m"
    },
    equipo: {
      singular: "Integrante",
      plural: "Equipo",
      genero: "m"
    }
  },
  pipeline: {
    etapas: [
      {
        id: "nuevo",
        nombre: "Nuevo",
        tipo: "abierta"
      },
      {
        id: "contactado",
        nombre: "Contactado",
        tipo: "abierta"
      },
      {
        id: "reunion",
        nombre: "Reunión agendada",
        tipo: "abierta"
      },
      {
        id: "propuesta",
        nombre: "Propuesta",
        tipo: "abierta"
      },
      {
        id: "ganado",
        nombre: "Ganado",
        tipo: "ganada"
      },
      {
        id: "perdido",
        nombre: "Perdido",
        tipo: "perdida"
      }
    ],
    fuentes: [
      "Instagram",
      "Referido",
      "Sitio web",
      "WhatsApp",
      "Anuncios"
    ],
    diasAlertaContacto: 7
  },
  citas: {
    duracionMinutos: 45,
    horaInicio: 9,
    horaFin: 19,
    resultados: [
      "Interesado",
      "Seguimiento",
      "Cerró",
      "No interesado"
    ],
    presencial: false
  },
  clientes: {
    estados: [
      "Activo",
      "En pausa",
      "Finalizado"
    ],
    etiquetaProgreso: "Avance"
  },
  ventas: {
    metodosPago: [
      "Transferencia",
      "Tarjeta",
      "Efectivo"
    ],
    planesCuotas: [
      1,
      3,
      6
    ],
    diasEntreCuotas: 30
  },
  roles: {
    cierre: "Vendedor",
    prospeccion: "Prospector",
    seguimiento: "Atención al cliente"
  },
  camposExtra: {},
  modulosOcultos: []
});
