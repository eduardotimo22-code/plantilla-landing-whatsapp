# Plantilla Landing Page — Negocios WhatsApp

Plantilla genérica para crear landing pages de negocios locales que venden por WhatsApp.
Basada en el proyecto Pizzería Juniors (Cozumel, Q.Roo).

---

## Cómo iniciar un nuevo cliente

Cuando el usuario diga **"nuevo cliente"** o **"nuevo negocio"**, sigue este proceso:

### PASO 1 — Entrevista (hazle estas preguntas al usuario)

Haz las preguntas de una en una o en bloques de 2-3. No todas de golpe.

**Bloque A — Identidad**
1. ¿Cuál es el nombre del negocio?
2. ¿En qué ciudad/colonia está?
3. ¿Cuál es el slogan o frase que los identifica? (si no tienen, propón uno)
4. ¿Tienen logo? ¿En qué formato? (jpg, png, sin logo)

**Bloque B — Contacto**
5. ¿Número de WhatsApp principal? (con código de país: 52...)
6. ¿Tienen segundo número de WhatsApp?

**Bloque C — Identidad visual**
7. ¿Cuál es el color principal de su marca? (si no saben, pregunta qué sensación quieren transmitir)
8. ¿Quieren fondo claro u oscuro?

**Bloque D — Catálogo**
9. ¿Qué tipo de negocio es? (restaurante / servicio / tienda / otro)
10. ¿Cuántas categorías tiene su catálogo? ¿Cuáles son?
11. ¿Cuántos productos/servicios por categoría aproximadamente?
12. ¿Manejan extras o add-ons con costo adicional?
13. ¿Los productos tienen variantes? (tamaños, colores, etc.)

**Bloque E — Promociones**
14. ¿Tienen promociones o paquetes especiales? ¿Cuáles?

**Bloque F — Leads y base de datos**
15. ¿Quieren capturar datos de sus clientes (nombre, WhatsApp, correo)?
16. Si sí → ¿ya tienen un Google Sheet con el Apps Script? (pedir URL)

**Bloque G — Contenido extra**
17. ¿Tienen fotos del negocio o productos para la galería?
18. ¿Cuál es su horario de atención?
19. ¿Ofrecen envío a domicilio? ¿Tiene costo?

---

### PASO 2 — Genera config.js

Con las respuestas del cliente, genera el archivo `config.js` completo usando
la estructura definida en este proyecto. Si algún dato falta, usa un placeholder
claro como `'PENDIENTE'` para que el usuario lo complete después.

### PASO 3 — Copia y adapta los archivos base

Copia `index.html`, `style.css` y `app.js` de esta plantilla.
Ajusta únicamente lo que `config.js` no puede cubrir (estructura de secciones muy diferente).

### PASO 4 — Deploy

```bash
vercel --prod --yes
```

---

## Arquitectura de archivos

```
config.js     ← ÚNICO archivo que editas por cliente
app.js        ← lógica genérica (no tocar)
style.css     ← estilos genéricos (ajustar solo variables CSS)
index.html    ← estructura genérica (no tocar)
CLAUDE.md     ← este archivo
```

---

## Nichos recomendados

**Alimentos:** pizzerías, taquerías, pastelerías, marisquerías, juguerías,
hamburgueserías, sushi, catering, alitas.

**Belleza:** barberías, salones, nail studios, pestañas/cejas, spas.

**Servicios a domicilio:** limpieza, fumigación, pintura, cerrajería.

**Comercio local:** boutiques, florerías, tiendas de regalos, suplementos.

**Eventos:** fotografía, DJ, decoración, payasos.

---

## Google Apps Script — leads

Cada cliente necesita su propio script. Código base:

```js
function doPost(e) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const data  = JSON.parse(e.postData.contents);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(['Fecha','Hora','Nombre','WhatsApp','Correo','Pedido']);
    sheet.getRange(1,1,1,6).setFontWeight('bold');
  }
  const now = new Date();
  sheet.appendRow([
    Utilities.formatDate(now,'America/Mexico_City','dd/MM/yyyy'),
    Utilities.formatDate(now,'America/Mexico_City','HH:mm:ss'),
    data.nombre||'', data.numero||'', data.correo||'', data.pedido||''
  ]);
  return ContentService
    .createTextOutput(JSON.stringify({status:'ok'}))
    .setMimeType(ContentService.MimeType.JSON);
}
```

Desplegarlo como Web App con acceso: **Anyone**.
El fetch desde el frontend debe usar `mode: 'no-cors'` (Apps Script hace redirect 302).

---

## Flujo de pedido (core)

1. Cliente elige producto → variante → extras
2. Resumen en tiempo real con total
3. Botón WhatsApp → modal captura lead
4. Lead guardado en Google Sheets (fetch no-cors)
5. WhatsApp abre con mensaje pre-formateado

---

## Variables CSS clave

```css
--color-primary   /* color principal de marca */
--color-bg        /* fondo de página */
--color-text      /* texto principal */
--color-wa        /* siempre #25D366 (WhatsApp verde) */
```
