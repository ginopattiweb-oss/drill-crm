---
name: nuevo-rubro
description: Crea un preset nuevo en /presets para un rubro que no está cubierto (gimnasio, estudio contable, academia, taller, constructora, estética, seguros, etc.), con vocabulario, etapas, campos extra y datos de ejemplo realistas del rubro. Usala desde la instalación cuando la persona elige "Otro", o cuando pidan "agregá un preset para X" o "quiero venderle esto a un/a X".
---

# Nuevo rubro

Un preset es un archivo `presets/<rubro>.ts` que exporta `{ config, semilla }` con el tipo `Preset` de `presets/tipos.ts`. Tomá como modelo el preset más parecido (`inmobiliaria.ts`, `clinica.ts`, `agencia.ts` o `generico.ts`) y copiá su estructura.

## 1. Entendé el rubro antes de escribir
Con lo que contó la persona (y tu conocimiento del rubro), definí:
- **Vocabulario real del rubro**: cómo llaman a un interesado, a un cliente, a la cita, a lo que venden, a la venta y al cobro. Ejemplos: gimnasio = "Interesado", "Socio", "Clase de prueba", "Plan", "Membresía", "Cuota". Estudio contable = "Prospecto", "Cliente", "Reunión", "Servicio", "Contrato de abono", "Honorario".
- **Proceso de venta en 4 a 6 etapas**, con exactamente una `ganada` y como máximo una `perdida`.
- **Fuentes de contacto** típicas del rubro.
- **2 a 5 campos extra** que de verdad usan (no inventes de más). Marcá con `destacado` los 1 o 2 más útiles en una tarjeta.
- **Roles**: quién cierra, quién prospecta o agenda, quién acompaña después de la venta.
- **Cómo cobran**: métodos, planes de cuotas y frecuencia (`diasEntreCuotas`: 30 para mensual, 7 para semanal).

## 2. Escribí `presets/<rubro>.ts`
- `rubro` en minúsculas, sin tildes ni espacios (`gimnasio`, `estudio-contable` no: usá `estudioContable`). El nombre del archivo tiene que coincidir.
- `marca`: `nombreSistema: "Drill"` (el nombre del producto); `negocio` con un nombre de ejemplo creíble para el rubro. Sin marcas reales de terceros.
- `semilla.catalogo`: 3 o 4 productos o servicios con precios realistas para la moneda configurada.
- `semilla.equipo`: 4 personas (2 de cierre, 1 de prospección, 1 de seguimiento) con nombres del país del negocio.
- `semilla.nombres`: 30 nombres de personas (o de empresas si el negocio es B2B).
- `semilla.tituloCita`: una función que arme un título natural, por ejemplo `(lead, cat) => \`Clase de prueba con ${lead.split(" ")[0]}\``.
- `semilla.extras`: funciones que devuelvan valores de ejemplo para los campos extra, usando `elegir()`.

## 3. Probalo
```bash
npm run config:preset -- <rubro>
npm run config:validar
npm run db:semilla -- --forzar
npm run typecheck
```
Abrí http://localhost:3000 y revisá con ojo crítico: ¿el embudo tiene sentido?, ¿los textos suenan a ese rubro?, ¿las tarjetas del pipeline muestran los datos que importan? Si algo suena forzado, corregilo.

## 4. Dejalo disponible
- Agregá el rubro a la lista de la skill `instalar` (Ronda 1) si es un rubro que se va a repetir.
- Mencioná en el resumen que el preset quedó guardado y se puede reutilizar para el próximo cliente del mismo rubro.
