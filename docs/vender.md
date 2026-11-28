# Cómo presentarlo y entregarlo

Esta guía es para quien implementa el CRM para un cliente.

## Antes de la reunión
1. Instalalo con el rubro del cliente y su nombre (`guias/instalar.md`). Con datos de ejemplo se ve vivo desde el primer minuto.
2. Si podés, usá los colores de su marca (`guias/personalizar.md`, sección Colores).
3. Practicá el recorrido de demo de abajo dos o tres veces.

## Recorrido de demo (5 minutos)
1. **Inicio**: "Esto es lo primero que ves a la mañana": ingresos del mes, lo que hay que cobrar, la agenda de hoy y el embudo.
2. **Pipeline**: arrastrá un contacto a la etapa ganada. Se abre la conversión, elegís el plan de cuotas y el cliente, la venta y las cuotas se crean solas. Volvé a Inicio: los ingresos subieron.
3. **Cmd+K**: buscá a cualquier persona por nombre y abrí su ficha en un segundo.
4. **Tiempo real**: con la pantalla dividida, cambiá algo desde otra pestaña (o desde la consola de Neon) y mostrá cómo aparece solo.
5. **Finanzas**: cuotas vencidas y "Registrar pago" en un clic.

## Qué ofrecer
- **Implementación**: configuración a medida, carga inicial de datos, usuarios del equipo, dominio propio.
- **Capacitación**: una sesión con el equipo.
- **Mantenimiento mensual**: ajustes, campos nuevos, reportes, soporte. Con Claude, cada ajuste lleva minutos.
- **Agente de IA** (próximamente): atención por WhatsApp que agenda y registra en el mismo CRM.

## Entrega
Seguí `guias/publicar.md`: base de producción limpia, un usuario por persona, deploy en Vercel, checklist de entrega y mensaje para el cliente.

## Costos de infraestructura para el cliente
- Neon: plan gratuito para empezar; plan pago si crece mucho.
- Vercel: plan gratuito para uso personal; para uso comercial, revisá los términos vigentes de Vercel y elegí el plan que corresponda.
- Dominio propio: el costo anual del proveedor.
