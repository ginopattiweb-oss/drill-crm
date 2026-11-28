# Base de datos en Neon

Neon es Postgres en la nube con un plan gratuito generoso (0,5 GB de almacenamiento por proyecto, suficiente para miles de clientes y años de actividad de un negocio chico). Se suspende sola cuando nadie la usa y despierta en menos de un segundo.

## Crear el proyecto

1. Entrá a https://console.neon.tech y creá una cuenta.
2. **New project**: poné el nombre del negocio y elegí la región más cercana a donde está el negocio (por ejemplo, São Paulo para Argentina, Virginia para México).
3. En el panel del proyecto tocá **Connect**.
4. Copiá la cadena con **Connection pooling activado**. El host tiene `-pooler` en el nombre. Esa va en `DATABASE_URL`.
5. Desactivá el pooling y copiá la otra. Esa va en `DATABASE_URL_UNPOOLED`.

Las dos terminan en `?sslmode=require`. Si no, agregalo.

## `.env.local`

```bash
DATABASE_URL="postgresql://usuario:clave@ep-xxxx-pooler.sa-east-1.aws.neon.tech/neondb?sslmode=require"
DATABASE_URL_UNPOOLED="postgresql://usuario:clave@ep-xxxx.sa-east-1.aws.neon.tech/neondb?sslmode=require"
SESION_SECRETO="<64 caracteres hexadecimales>"
ADMIN_EMAIL="admin@negocio.com"
ADMIN_PASSWORD="<clave de 8 caracteres o más>"
```

## Por qué dos cadenas

- **Pooled** (`DATABASE_URL`): para las consultas normales. Aguanta muchas conexiones cortas, ideal para servidores serverless como Vercel.
- **Directa** (`DATABASE_URL_UNPOOLED`): para el tiempo real. El CRM se queda escuchando (`LISTEN crm_cambios`) y eso necesita una conexión directa. Si falta, el CRM usa la pooled y, si el tiempo real no funciona, pasa a modo manual.

Mientras haya alguien con el CRM abierto, esa conexión mantiene la base despierta. Cuando se cierran todas las pestañas, el servidor suelta la conexión a los 30 segundos y Neon puede suspenderse.

## Probar el tiempo real desde la consola de Neon

En **SQL Editor** de Neon:

```sql
update leads set interes = 5 where id = (select id from leads limit 1);
```

En el CRM, el indicador de la barra superior emite un haz, la tarjeta se ilumina con una onda turquesa y aparece un aviso "Cambio hecho directamente en la base".

## Producción

Usá un proyecto de Neon por cliente. Neon permite ramas (branches): podés tener `main` para producción y una rama `demo` con datos de ejemplo para mostrar, sin que se mezclen.
