# Webhooks entrantes

Las rutas bajo `/api/webhooks/` quedan fuera del login (ver `src/proxy.ts`).
Están reservadas para integraciones que llegan desde afuera, como el agente de WhatsApp.

Reglas para agregar una:
1. Verificá siempre una firma o un secreto compartido antes de hacer nada.
2. Escribí con `transaccion({ origen: "whatsapp" }, ...)` o `origen: "agente"` para que la actividad quede marcada.
3. Usá las funciones de `src/servidor/acciones/` en lugar de SQL suelto.
