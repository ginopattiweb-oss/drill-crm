# Arquitectura

```
crm.config.ts              Configuración del negocio (lo único que cambia por cliente)
presets/                   Puntos de partida por rubro, con datos de ejemplo
migraciones/               SQL de Postgres (tablas, triggers de actividad y NOTIFY)
scripts/                   migrar, semilla, usuario, aplicar-preset, validar-config, verificar, capturas
src/
  config/                  Contrato (tipos.ts) y esquema de campos núcleo y extra (esquema.ts)
  proxy.ts                 Protege todo detrás del login (en Next 16, proxy reemplaza a middleware)
  servidor/
    db.ts                  Pool de Postgres y transacciones marcadas con su origen
    repositorio.ts         CRUD genérico guiado por el esquema, con validación Zod
    acciones/              Acciones de negocio tipadas (también serán herramientas del agente)
    lecturas.ts            Listar, buscar, obtener y métricas (herramientas de lectura del agente)
    eventos.ts             Una conexión LISTEN por proceso, reparte cambios por SSE
  app/api/
    datos                  Una sola carga inicial con todo
    eventos                Server-Sent Events con cada cambio
    registros/[tabla]/[id] Crear, editar, eliminar genérico
    acciones/[nombre]      Ejecuta una acción de negocio
    adjuntos               Archivos (PDF e imágenes) guardados en Postgres
    sesion                 Ingresar y salir
    estado                 Salud de la base para el módulo Sistema
    webhooks/              Reservado para integraciones entrantes (WhatsApp)
  cliente/
    store.ts               Zustand: registros, conexión, pulsos, panel, diálogos, preferencias
    api.ts                 Escrituras optimistas con reversión y reintento
    sincronizacion.ts      Carga inicial, SSE con reconexión, modo manual
  lib/                     Fechas en la zona del negocio, formato, métricas puras
  componentes/
    os/                    Escritorio, aurora, barra de estado, dock, paleta, panel de registro, diálogos
    modulos/               Inicio, Pipeline, Agenda, Clientes, Finanzas, Equipo, Catálogo, Base, Sistema
    graficos/              Minigráfico, anillo, embudo (SVG a mano)
    ui/                    Tarjeta de vidrio, número que rueda, segmentado, diálogo, movimiento
```

## Flujo de datos

1. Al abrir, el navegador pide `/api/datos` una vez y llena el store. Métricas, filtros y búsqueda se calculan en el navegador: no hay estados de carga después del arranque.
2. Se abre una conexión SSE a `/api/eventos`.
3. Una edición cambia la pantalla al instante (optimista), el servidor valida con Zod y escribe en una transacción marcada con `crm.origen = 'sistema'`.
4. El trigger `crm_registrar_cambio` guarda la entrada en `actividad` (con los campos modificados y el origen) y hace `NOTIFY crm_cambios`.
5. El servidor recibe la notificación, lee el registro y lo manda por SSE a todas las pestañas. La pestaña que hizo el cambio lo reconoce como propio; las demás muestran el pulso en vivo.
6. Si alguien edita directo en la base (consola de Neon, otra app), el trigger lo marca como `externo` y el flujo es el mismo.

## Seguridad

- Contraseñas con scrypt y sesiones firmadas con HMAC (`src/lib/firma.ts`), cookie `httpOnly`.
- `src/proxy.ts` exige sesión en todo salvo `/ingresar`, `/api/sesion` y `/api/webhooks/*`.
- Toda entrada al servidor se valida con Zod contra el esquema.
- Las consultas usan parámetros (`$1`); los nombres de tabla se validan contra la lista fija.
- Las credenciales viven solo en variables de entorno del servidor.

## Diseño y movimiento

- Tokens en `src/app/globals.css`. Turquesa solo para lo vivo (sincronización, línea del ahora, registro que cambió, foco).
- Vidrio: tarjetas sin blur; solo lo que flota (paneles, paleta, dock, avisos) lleva `backdrop-filter`.
- Movimiento: curva `cubic-bezier(0.22, 1, 0.36, 1)`, resortes amortiguados, cascada de 60 ms, salidas al 60% de la duración, una sola protagonista animada por vista. `prefers-reduced-motion` deja todo quieto pero íntegro.
- Navegación entre módulos con `<ViewTransition>` de React 19.
