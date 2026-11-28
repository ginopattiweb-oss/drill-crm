---
name: instalar
description: Instalación guiada del CRM para un negocio nuevo. Entrevista a la persona sobre el negocio (rubro, cómo llaman a sus clientes, etapas de venta, datos que necesitan, equipo, cobros), conecta la base de datos Neon, escribe crm.config.ts, carga datos de ejemplo y deja el sistema corriendo. Usala cuando CONFIGURADO es false en crm.config.ts, o cuando pidan "instalá este repositorio", "configuralo para mi cliente", "arrancar", "setup", "empezar de cero" o adaptar el CRM a otro negocio.
---

# Instalación guiada

Vas a dejar este CRM funcionando para un negocio real. La persona que te habla suele ser quien lo implementa para un cliente y se lo vende. Puede no ser programadora: explicá poco, preguntá lo justo y hacé vos todo lo técnico.

**Objetivo final:** `npm run dev` corriendo en http://localhost:3000, con la marca, el vocabulario, las etapas y los campos del negocio, datos de ejemplo creíbles, y la persona ingresando con su usuario.

Avanzá por fases. Al terminar cada una, decí en una línea qué quedó listo. No pases a la siguiente si la anterior falló.

## Fase 0. Presentación (un solo mensaje, corto)

Explicá en 3 o 4 líneas qué va a pasar: "Te hago unas preguntas sobre el negocio (5 minutos), conectamos una base de datos gratuita en Neon y te dejo el CRM andando con datos de ejemplo de ese rubro". Después arrancá con la primera ronda de preguntas sin esperar confirmación.

## Fase 1. Entrevista

Usá la herramienta de preguntas con opciones (AskUserQuestion) cuando esté disponible: máximo 4 preguntas por ronda, opciones concretas y la recomendada primero. Si no está disponible, preguntá en texto, numerado y breve. **Siempre proponé valores por defecto sacados del preset del rubro**, así la persona solo confirma o corrige.

### Ronda 1: el negocio
1. **Rubro.** Opciones: Inmobiliaria, Clínica o consultorio, Agencia o servicios profesionales, Otro (que lo describa). Mapeo: `inmobiliaria`, `clinica`, `agencia`, `generico`. Si dice "Otro", después de la entrevista cargá la skill `nuevo-rubro`. Un estudio contable, un gimnasio o una academia pueden partir de `agencia` o `generico` si el proceso se parece: decidilo vos y contáselo.
2. **Nombre del negocio** (texto libre).
3. **País y moneda.** De ahí sacás `region.locale`, `region.zonaHoraria` y `region.moneda` (por ejemplo Argentina en dólares: `es-AR`, `America/Argentina/Buenos_Aires`, `USD`, `US$`; México en pesos: `es-MX`, `America/Mexico_City`, `MXN`, `MX$`; España: `es-ES`, `Europe/Madrid`, `EUR`, `€`).
4. **Qué vende**, en una línea (va a `marca.descripcion`).

Apenas sepas el rubro, leé `presets/<rubro>.ts` para usar sus valores como propuesta en las rondas siguientes.

### Ronda 2: vocabulario y proceso de venta
1. **Cómo llaman a las personas interesadas y a los clientes.** Proponé los del preset ("Consultas" y "Pacientes", "Interesados" y "Clientes"). Lo mismo para citas ("Turnos", "Visitas", "Reuniones"), catálogo ("Tratamientos", "Propiedades", "Servicios"), ventas y pagos. Mostralo como una lista corta y pedí que corrijan solo lo que no les cierre.
2. **Etapas del proceso de venta**, en orden. Proponé las del preset. Tiene que haber exactamente una etapa "ganada" (dispara la conversión a cliente) y como máximo una "perdida".
3. **De dónde llegan los contactos** (fuentes): Instagram, referidos, web, WhatsApp, portales, etc.
4. **Citas presenciales u online.** Define si se pide "Lugar" o "Link de la reunión".

### Ronda 3: datos y equipo
1. **Qué datos extra necesitan guardar** de cada interesado, cliente o producto. Proponé los `camposExtra` del preset y preguntá qué agregar o sacar. Tipos posibles: texto, textoLargo, email, telefono, url, numero, moneda, porcentaje, fecha, fechaHora, seleccion (con opciones), multiple, casilla, valoracion. Marcá con `destacado: true` los 1 o 2 que conviene ver en las tarjetas del pipeline.
2. **Cómo se llaman los tres roles del equipo**: quien cierra ventas (`roles.cierre`), quien prospecta o agenda (`roles.prospeccion`) y quien hace el seguimiento después de la venta (`roles.seguimiento`). Si el negocio no distingue roles, usá el mismo nombre en los tres.
3. **Cómo cobran**: métodos de pago y planes de cuotas que ofrecen (por ejemplo contado, 3 o 6 cuotas), y cada cuántos días vence una cuota.
4. **Estados del cliente** después de la venta y qué mide la barra de progreso ("Avance del tratamiento", "Avance de la obra").

### Ronda 4: marca y alcance
1. **Nombre del sistema** que va a ver el cliente. Por defecto es **Drill**; se puede dejar así o usar el nombre que quiera el cliente (por ejemplo "Lumen OS" para una clínica Lumen).
2. **Módulos que no necesitan** (Agenda, Clientes, Finanzas, Equipo, Catálogo, Base). Por defecto, ninguno oculto.
3. **Datos de ejemplo o base vacía.** Recomendá datos de ejemplo para probar y mostrar el CRM; se pueden borrar antes de entregarlo.
4. **Email del administrador** (el primer usuario). La contraseña la escribe la persona directamente en `.env.local`, o la generás vos y se la mostrás una sola vez.

Si alguna respuesta es ambigua, elegí lo más razonable y anotalo para el resumen final. No hagas más de 4 rondas.

## Fase 2. Base de datos en Neon

Neon es Postgres serverless con plan gratuito. Hay dos caminos; ofrecé el A y caé al B si no funciona.

**A. Con la CLI de Neon (más rápido).** Verificá los comandos con `npx neonctl --help` antes de usarlos.
```bash
npx neonctl auth                                   # abre el navegador para iniciar sesión
npx neonctl projects create --name <nombre-del-negocio> --output json
npx neonctl connection-string --project-id <id> --pooled     # para DATABASE_URL
npx neonctl connection-string --project-id <id>              # para DATABASE_URL_UNPOOLED
```

**B. Desde la web.** Guiá a la persona: entrar a https://console.neon.tech, crear una cuenta y un proyecto (región cercana al negocio), tocar **Connect**, copiar la cadena con **Connection pooling** activado (va en `DATABASE_URL`) y la misma sin pooling (va en `DATABASE_URL_UNPOOLED`). Detalle completo en `docs/neon.md`.

Después:
1. Copiá `.env.example` a `.env.local` si no existe.
2. Completá `DATABASE_URL` y `DATABASE_URL_UNPOOLED`. Si la persona pega las cadenas en el chat, escribilas vos en `.env.local` y **no las repitas** en tus respuestas.
3. Generá `SESION_SECRETO` con `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` y escribilo en `.env.local`.
4. Completá `ADMIN_EMAIL` y `ADMIN_PASSWORD` (8 caracteres o más).
5. Verificá que `.env.local` esté ignorado: `git check-ignore .env.local` tiene que imprimir el nombre.

## Fase 3. Aplicar la configuración

1. `npm install` si falta `node_modules`.
2. `npm run config:preset -- <rubro>` escribe `crm.config.ts` como objeto literal a partir del preset.
3. Editá `crm.config.ts` con todas las respuestas de la entrevista. Respetá el contrato de `src/config/tipos.ts`: claves en camelCase sin tildes, `genero` "m" o "f" para cada entidad (sirve para escribir "Nuevo turno" o "Nueva visita"), ids de etapas en camelCase y estables (si después se renombra una etapa, cambiá el `nombre`, nunca el `id`).
4. Si el rubro es nuevo, cargá la skill `nuevo-rubro` para crear `presets/<rubro>.ts` con datos de ejemplo del rubro y volvé.
5. Corré `npm run config:validar` hasta que diga "Configuración válida."

## Fase 4. Base de datos y datos de ejemplo

```bash
npm run db:migrar
npm run db:semilla                 # con datos de ejemplo del rubro
# o bien
npm run db:semilla -- --vacia      # solo el administrador
```
Si la semilla dice que la base ya tiene datos, preguntá antes de usar `--forzar`, porque borra todo.

Después corré `npm run verificar`: crea registros de prueba, prueba las acciones y el tiempo real, y limpia. Tiene que terminar en "Todo verificado."

## Fase 5. Levantarlo y mostrarlo

1. `npm run dev` en segundo plano. Esperá a que diga "Ready".
2. Indicá: abrir http://localhost:3000 e ingresar con `ADMIN_EMAIL` y la contraseña.
3. Sugerí un recorrido de 1 minuto: Inicio (embudo y agenda), Pipeline (arrastrar una tarjeta a la etapa ganada convierte en cliente), Cmd+K o Ctrl+K para buscar cualquier cosa, y el Sistema (estado de la conexión).
4. Para mostrar el tiempo real: abrir la consola SQL de Neon y correr un `update` sobre un lead. El cambio aparece solo, con una onda turquesa.

## Fase 6. Cerrar

1. Cambiá `export const CONFIGURADO = false;` a `true` en `crm.config.ts`.
2. Corré `npm run typecheck`.
3. Si es un repositorio git, ofrecé hacer un commit con el mensaje "Configurar CRM para <negocio>".
4. Resumen final, corto:
   - Qué se configuró (vocabulario, etapas, campos extra, roles, moneda).
   - Lo que decidiste vos sin preguntar.
   - Cómo ingresar.
   - Próximos pasos: ajustar cosas con la skill `personalizar`, y publicarlo para el cliente con la skill `publicar` (Vercel más Neon, usuarios del equipo, dominio).

## Problemas comunes

| Síntoma | Causa y solución |
| --- | --- |
| `Falta DATABASE_URL` | No existe `.env.local` o la variable está vacía. Volvé a la fase 2. |
| `password authentication failed` | La contraseña de la cadena de Neon está mal copiada. Pedí copiarla de nuevo desde Connect. |
| `self-signed certificate` o error de SSL | Falta `?sslmode=require` al final de la cadena de Neon. |
| La semilla dice "Definí ADMIN_EMAIL y ADMIN_PASSWORD" | Completar esas dos variables en `.env.local`. |
| El indicador dice "Manual" en lugar de "En vivo" | La conexión directa no permite LISTEN. Revisá `DATABASE_URL_UNPOOLED` (sin `-pooler` en el host). El CRM funciona igual: se sincroniza al volver a la pestaña. |
| `config:validar` falla | Leé el mensaje: dice el campo exacto. Lo más común es una clave con espacios o tildes, o dos etapas ganadas. |
| Puerto 3000 ocupado | `npm run dev -- -p 3001`. |
