// =====================================================================
// CONFIG.JS — Datos del negocio
// Este es el ÚNICO archivo que debes editar para cada cliente.
// =====================================================================

const CONFIG = {

  // -------------------------------------------------------------------
  // IDENTIDAD DEL NEGOCIO
  // -------------------------------------------------------------------
  nombre:    'NOMBRE DEL NEGOCIO',
  slogan:    'Tu slogan aquí',
  ciudad:    'Ciudad, Estado',
  logo:      'logo.jpg',            // nombre del archivo de imagen

  // -------------------------------------------------------------------
  // COLORES DE MARCA
  // Puedes usar hex (#CC2200), rgb o nombres CSS
  // -------------------------------------------------------------------
  colorPrimario: '#CC2200',         // color principal (botones, header, badges)
  colorFondo:    '#FFF8F0',         // fondo general de la página
  colorTexto:    '#1a1a1a',         // texto principal

  // -------------------------------------------------------------------
  // WHATSAPP
  // Formato: código de país + número, sin +, sin espacios
  // Ejemplo México: 529871177992
  // -------------------------------------------------------------------
  whatsapp:    '52XXXXXXXXXX',
  whatsapp2:   '',                  // dejar vacío si no hay segundo número

  // -------------------------------------------------------------------
  // GOOGLE SHEETS — Captura de leads
  // URL del Apps Script desplegado como Web App
  // Dejar vacío ('') para deshabilitar la captura de leads
  // -------------------------------------------------------------------
  sheetUrl: '',

  // -------------------------------------------------------------------
  // HORARIO Y ENVÍO
  // -------------------------------------------------------------------
  horario:       'Lun–Dom 12:00–22:00',
  envio:         'Envío gratis',    // ej: 'Envío $30' o 'Solo recolección'
  tiempoEntrega: '30–45 min',
  tieneEntrega:  true,              // true = muestra campo dirección en armador + paso 2 en modal lead

  // -------------------------------------------------------------------
  // GALERÍA — imágenes del negocio (nombres de archivo)
  // -------------------------------------------------------------------
  galeria: [
    'foto1.jpg',
    'foto2.jpg',
    'foto3.jpg',
  ],

  // -------------------------------------------------------------------
  // EXTRAS / ADD-ONS
  // Opciones que el cliente puede agregar a cualquier producto con costo
  // Dejar vacío [] si el negocio no maneja extras
  // -------------------------------------------------------------------
  extras: [
    // { id: 'extra1', label: 'Descripción del extra', price: 30 },
  ],

  // -------------------------------------------------------------------
  // CATEGORÍAS Y PRODUCTOS
  //
  // Estructura flexible — adaptar según nicho:
  //   Restaurante:  items con { mediana, grande } o { chico, grande }
  //   Servicio:     items con { precio } o { precio1, precio2 }
  //   Tienda:       items con { precio } o { tallas: [...] }
  //
  // Cada categoría: { label, emoji, items: [...] }
  // Cada item:      { id, name, description, ...precios }
  // -------------------------------------------------------------------
  categorias: {

    categoria1: {
      label: 'Categoría 1',
      emoji: '⭐',
      items: [
        {
          id:          'producto-1',
          name:        'Nombre del producto',
          description: 'Descripción breve',
          precio:      100,           // precio único
          // mediana: 100,            // o dos tamaños
          // grande:  130,
        },
      ],
    },

    categoria2: {
      label: 'Categoría 2',
      emoji: '🔥',
      items: [
        {
          id:          'producto-2',
          name:        'Nombre del producto',
          description: 'Descripción breve',
          precio:      150,
        },
      ],
    },

  },

  // -------------------------------------------------------------------
  // PROMOCIONES
  // Paquetes o combos especiales
  // Dejar vacío [] si no hay promos activas
  // -------------------------------------------------------------------
  promos: [
    {
      id:       'promo1',
      number:   1,
      price:    200,
      featured: true,                // true = badge "MÁS POPULAR"
      label:    'Nombre de la promo',
      items: [
        'Producto A',
        'Producto B',
      ],
      message:  '¡Hola! Quiero el Promo #1 ($200):\n• Producto A\n• Producto B\n\n¿Está disponible? 😊',
    },
  ],

};
