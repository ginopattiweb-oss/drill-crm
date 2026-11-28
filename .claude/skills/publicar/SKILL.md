---
name: publicar
description: Publica el CRM en internet para el cliente (Vercel + Neon), crea los usuarios del equipo, prepara la base para la entrega y arma el checklist de entrega. Usala cuando pidan "subilo", "publicalo", "deploy", "ponelo online", "entregarlo al cliente", "crear usuarios", "dominio propio" o "pasarlo a producción".
---

# Publicar y entregar

Requisito: la instalación ya está hecha (`CONFIGURADO = true`) y el CRM funciona en local. Confirmá con la persona **qué base va a usar producción**: lo recomendado es un proyecto de Neon separado para cada cliente (o al menos una rama `main` limpia, sin datos de ejemplo).

## 1. Preparar la base de producción
1. Si la base de producción es nueva: con las cadenas de producción en `.env.local` (o exportadas en la terminal), correr:
   ```bash
   npm run db:migrar
   npm run db:semilla -- --vacia     # solo el administrador, sin datos de ejemplo
   ```
   Si quieren arrancar con los datos que cargaron en la demo, no corras la semilla.
2. Crear un usuario por persona del equipo:
   ```bash
   npm run usuario -- --email ana@negocio.com --nombre "Ana Pérez" --rol cierre --clave "<clave temporal>"
   ```
   Roles: `cierre`, `prospeccion`, `seguimiento`, `admin`. Generá claves temporales fuertes y pasáselas a la persona **una sola vez**. Recomendá que las cambien (por ahora, volviendo a correr el comando con una clave nueva).

## 2. Subir el código a GitHub
- Un repositorio **privado** por cliente. Si la persona usa `gh`: `gh repo create <cliente>-crm --private --source . --push`.
- Verificá antes de subir que `.env.local` no esté en el commit: `git status --ignored | grep env`.

## 3. Deploy en Vercel
Camino recomendado (desde la web):
1. Entrar a https://vercel.com/new, importar el repositorio.
2. En **Storage**, conectar Neon con la integración oficial, o cargar a mano las variables:
   - `DATABASE_URL`: cadena con pooling.
   - `DATABASE_URL_UNPOOLED`: cadena directa (sin `-pooler`). Es la que permite el tiempo real.
   - `SESION_SECRETO`: uno **nuevo** para producción (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`).
3. Deploy. Al terminar, abrir la URL, ingresar con el admin y revisar el indicador **En vivo** en la barra superior.

Con la CLI (`npx vercel`): `vercel link`, `vercel env add DATABASE_URL production` (y las otras dos), `vercel --prod`.

Sobre el tiempo real en Vercel: la ruta `/api/eventos` es un stream de hasta 300 segundos. Antes de que se corte, el servidor avisa y el navegador se reconecta solo, así que no se pierden cambios. Si el plan no permite streams largos, el CRM pasa solo a modo manual (sincroniza al volver a la pestaña).

## 4. Dominio propio (opcional)
En Vercel: Project, Settings, Domains, agregar `crm.negocio.com` y crear el registro CNAME que indique Vercel en el proveedor del dominio.

## 5. Checklist de entrega
Recorrelo con la persona y marcá cada punto:
- [ ] Ingresa con el admin en la URL de producción.
- [ ] Cada persona del equipo tiene usuario y clave temporal.
- [ ] No quedaron datos de ejemplo (o el cliente quiere conservarlos).
- [ ] Indicador "En vivo" en verde turquesa.
- [ ] Se puede crear un lead, moverlo a la etapa ganada y convertirlo en cliente.
- [ ] Registrar un pago actualiza Finanzas.
- [ ] El cliente sabe dónde ver su base en Neon (para exportar sus datos cuando quiera).
- [ ] Copia de seguridad: Neon guarda historial (point-in-time restore); indicar cuántos días según el plan.

## 6. Mensaje para el cliente
Ofrecé redactar un mensaje de entrega corto con: la URL, cómo ingresar, qué puede hacer en cada módulo (en una línea por módulo, con el vocabulario del negocio) y a quién escribir si algo falla. Sin claves en el mensaje: esas van por un canal aparte.
