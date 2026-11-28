# Drill CRM

**Drill** es un CRM premium que **Claude instala y adapta por vos** a cualquier negocio: inmobiliarias, clínicas, agencias o el rubro que necesites. Lo clonás, le decís a Claude "instalá este repositorio", respondés unas preguntas sobre el negocio y en minutos tenés un sistema propio, con la marca, el vocabulario y el proceso de venta de tu cliente, listo para mostrar y vender.

## Qué trae

- **Inicio**: ingresos del mes, cobranzas, embudo vivo de contactos a cobrado, agenda del día con la línea del ahora, ranking del equipo y cuotas vencidas.
- **Pipeline**: tablero kanban con arrastrar y soltar. Soltar en la etapa ganada convierte al contacto en cliente y genera la venta con sus cuotas.
- **Agenda**: semana y lista, con control de superposición de horarios por responsable.
- **Clientes**: progreso, situación de pagos y contratos en PDF.
- **Finanzas**: cobrado contra proyectado, calendario de vencimientos, ventas y vencidas.
- **Equipo**, **Catálogo**, **Base** (explorador de todas las tablas con edición en celda) y **Sistema**.
- **Tiempo real**: si alguien cambia algo (otra persona del equipo, o directo en la base), aparece solo en todas las pantallas.
- **Paleta de comandos** (Cmd+K o Ctrl+K) para llegar a cualquier registro en segundos.
- **Login** por usuario para cada persona del equipo.
- **Preparado para un agente de IA**: las acciones de negocio son funciones tipadas que el agente va a poder usar como herramientas.

## Cómo se usa

Necesitás [Claude Code](https://claude.com/claude-code), Node.js 20 o más nuevo y una cuenta gratuita en [Neon](https://neon.tech).

```bash
git clone https://github.com/ginopattiweb-oss/drill-crm.git crm-mi-cliente
cd crm-mi-cliente
claude
```

Y escribí:

> Instalá este repositorio

Claude te va a preguntar para qué tipo de negocio es, cómo llaman a sus clientes, qué etapas tiene su venta, qué datos necesitan guardar, cómo cobran y cómo se llama el negocio. Después conecta la base de datos, configura todo, carga datos de ejemplo del rubro y te deja el CRM corriendo en http://localhost:3000.

Más adelante podés pedirle cosas como:

- "Agregá un campo de presupuesto a los interesados"
- "Cambiá las etapas del pipeline"
- "Ponele los colores de la marca del cliente"
- "Publicalo en Vercel y creá los usuarios del equipo"
- "Armá un preset para gimnasios"

## Rubros incluidos

| Preset | Vocabulario |
| --- | --- |
| `inmobiliaria` | Interesados, Visitas, Propiedades, Operaciones, Cobros |
| `clinica` | Consultas, Turnos, Pacientes, Tratamientos, Planes, Cuotas |
| `agencia` | Prospectos, Reuniones, Cuentas, Servicios, Contratos, Facturas |
| `generico` | Leads, Reuniones, Clientes, Productos, Ventas, Cuotas |

Para cualquier otro rubro, Claude crea un preset nuevo durante la instalación.

## Instalación manual (sin Claude)

```bash
npm install
cp .env.example .env.local        # completá las variables (ver docs/neon.md)
npm run config:preset -- clinica  # o inmobiliaria, agencia, generico
npm run setup                     # valida, migra y carga datos de ejemplo
npm run dev
```

## Documentación

- [`CLAUDE.md`](CLAUDE.md): instrucciones para Claude (y para quien quiera entender cómo trabaja).
- [`docs/configuracion.md`](docs/configuracion.md): todo lo que se puede configurar por negocio.
- [`docs/neon.md`](docs/neon.md): cómo crear y conectar la base de datos.
- [`docs/arquitectura.md`](docs/arquitectura.md): cómo está construido.
- [`docs/agente.md`](docs/agente.md): qué está preparado para sumar un agente de IA.
- [`docs/vender.md`](docs/vender.md): cómo presentarlo y entregarlo a un cliente.

## Stack

Next.js 16, React 19, TypeScript estricto, Tailwind 4, Motion, Zustand, Zod, Postgres en Neon con tiempo real por LISTEN/NOTIFY y Server-Sent Events. Gráficos SVG dibujados a mano con d3-scale y d3-shape. Fondo aurora en WebGL puro.
