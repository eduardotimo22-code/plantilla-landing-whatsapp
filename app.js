// =====================================================================
// APP.JS — Lógica genérica. NO editar por cliente.
// Todo lo específico del negocio viene de config.js
// =====================================================================

const WA_NUMBER   = CONFIG.whatsapp;
const WA_NUMBER_2 = CONFIG.whatsapp2 || '';
const SHEET_URL   = CONFIG.sheetUrl  || '';
const MENU        = CONFIG.categorias;
const EXTRAS      = CONFIG.extras    || [];
const PROMOS      = CONFIG.promos    || [];

// Detecta si los items tienen dos variantes (mediana/grande) o precio único
function getVariantes(item) {
  if (item.mediana !== undefined && item.grande !== undefined) {
    return [{ key: 'mediana', label: 'Mediana', price: item.mediana },
            { key: 'grande',  label: 'Grande',  price: item.grande  }];
  }
  if (item.precio !== undefined) {
    return [{ key: 'precio', label: 'Precio', price: item.precio }];
  }
  // Soporte para variantes personalizadas: { v1: precio, v2: precio }
  const entries = Object.entries(item).filter(([k]) =>
    !['id','name','nombre','description','descripcion','ingredients','ingredientes'].includes(k)
    && typeof item[k] === 'number'
  );
  return entries.map(([k, v]) => ({ key: k, label: k.charAt(0).toUpperCase() + k.slice(1), price: v }));
}

// =====================================================================
// ESTADO DEL PEDIDO
// =====================================================================
const orderState = {
  item:       null,
  tabKey:     null,
  variantKey: null,
  extras:     [],
  notes:      '',
  address:    '',
};

// Carrito: array de { id, item, variantKey, variantPrice, extras }
const cart = [];

function getVariantPrice() {
  if (!orderState.item) return 0;
  const variantes = getVariantes(orderState.item);
  if (!variantes.length) return 0;
  const v = variantes.find(x => x.key === orderState.variantKey) || variantes[0];
  return v.price;
}

function getCartItemTotal(ci) {
  return ci.variantPrice + ci.extras.reduce((sum, id) => {
    const e = EXTRAS.find(x => x.id === id);
    return sum + (e ? e.price : 0);
  }, 0);
}

function getTotal() {
  return cart.reduce((sum, ci) => sum + getCartItemTotal(ci), 0);
}

// =====================================================================
// GOOGLE SHEETS — Leads
// =====================================================================
function saveLead(nombre, numero, correo, pedido) {
  if (!SHEET_URL) return;
  fetch(SHEET_URL, {
    method:  'POST',
    mode:    'no-cors',
    headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
    body:    JSON.stringify({ nombre, numero, correo, pedido }),
  }).catch(() => {});
}

// =====================================================================
// WHATSAPP
// =====================================================================
function buildWALink(text) {
  return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;
}

function buildOrderMessage() {
  const { address, notes } = orderState;

  let msg = `🛍️ *Pedido — ${CONFIG.nombre}*\n\n📋 Mi pedido:`;

  cart.forEach((ci, i) => {
    const nombre    = ci.item.name || ci.item.nombre || '';
    const variantes = getVariantes(ci.item);
    const variant   = variantes.find(x => x.key === ci.variantKey) || variantes[0];
    const varLabel  = variant.label !== 'Precio' ? ` (${variant.label})` : '';
    msg += `\n   ${i + 1}. ${nombre}${varLabel} — $${ci.variantPrice}`;
    ci.extras.forEach(id => {
      const e = EXTRAS.find(x => x.id === id);
      if (e) msg += `\n      • ${e.label} +$${e.price}`;
    });
  });

  msg += `\n\n💰 *Total: $${getTotal()}*`;
  if (address) msg += `\n\n📍 *Dirección:* ${address}`;
  if (notes)   msg += `\n\n📝 Notas: ${notes}`;
  msg += `\n\n📍 ${CONFIG.ciudad}\n¿Está disponible y cuánto tarda? 🙏`;

  return msg;
}

let pendingWAUrl = null;

function interceptWALink(url) {
  pendingWAUrl = url;
  if (SHEET_URL) {
    showLeadModal();
  } else {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

function openPendingWA(nombre, numero, correo, entrega) {
  if (!pendingWAUrl) return;
  let finalUrl = pendingWAUrl;
  if (nombre || numero || entrega) {
    try {
      const url  = new URL(pendingWAUrl);
      const base = decodeURIComponent(url.searchParams.get('text') || '');
      let suffix = `\n\n──────────────\n📋 *Mis datos:*`;
      if (nombre || numero) suffix += `\n👤 ${nombre || ''}  📱 ${numero || ''}`;
      if (correo)  suffix += `  📧 ${correo}`;
      if (entrega) suffix += `\n📍 ${entrega}`;
      url.searchParams.set('text', base + suffix);
      finalUrl = url.toString();
    } catch (_) {}
  }
  window.open(finalUrl, '_blank', 'noopener,noreferrer');
  pendingWAUrl = null;
}

function sendToWhatsApp() {
  if (cart.length === 0) return;
  interceptWALink(buildWALink(buildOrderMessage()));
}

// =====================================================================
// CARRITO
// =====================================================================
function addToCart() {
  if (!orderState.item) return;

  cart.push({
    id:           Date.now(),
    item:         orderState.item,
    variantKey:   orderState.variantKey,
    variantPrice: getVariantPrice(),
    extras:       [...orderState.extras],
  });

  orderState.item       = null;
  orderState.tabKey     = null;
  orderState.variantKey = null;
  orderState.extras     = [];

  const select = document.getElementById('pizza-select');
  if (select) select.value = '';
  document.querySelectorAll('.extra-checkbox').forEach(cb => { cb.checked = false; });
  renderVarianteStep(null);
  renderExtrasStep();
  updateSummary();
  document.getElementById('armar-pedido')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  setTimeout(() => document.getElementById('pizza-select')?.focus(), 450);
}

function removeFromCart(id) {
  const idx = cart.findIndex(x => x.id === id);
  if (idx !== -1) cart.splice(idx, 1);
  updateSummary();
}

// =====================================================================
// APLICAR CONFIG al DOM — inyecta colores y textos desde CONFIG
// =====================================================================
function applyConfig() {
  document.getElementById('brand-vars').textContent = `
    :root {
      --primary:    ${CONFIG.colorPrimario || '#CC2200'};
      --warm:       ${CONFIG.colorFondo    || '#FFF8F0'};
      --text-main:  ${CONFIG.colorTexto    || '#1a1a1a'};
    }
  `;

  document.getElementById('page-title').textContent =
    `${CONFIG.nombre} — ${CONFIG.ciudad} | Pide por WhatsApp`;
  document.getElementById('page-desc').setAttribute('content',
    `${CONFIG.slogan}. Pide por WhatsApp. ${CONFIG.ciudad}.`);

  const logoImg = document.getElementById('logo-img');
  logoImg.src = CONFIG.logo;
  logoImg.alt = `Logo ${CONFIG.nombre}`;
  document.getElementById('logo-nombre').textContent = CONFIG.nombre;
  document.getElementById('logo-sub').textContent    = `${CONFIG.slogan} · ${CONFIG.ciudad}`;

  document.getElementById('nav-wa-btn').href = buildWALink(`Hola, quiero hacer un pedido 😊`);

  document.getElementById('hero-ciudad').textContent = `📍 ${CONFIG.ciudad}`;
  document.getElementById('hero-nombre').innerHTML   =
    CONFIG.nombre.split(' ').length > 2
      ? `${CONFIG.nombre.split(' ').slice(0, -1).join(' ')}<br/><span>${CONFIG.nombre.split(' ').slice(-1)}</span>`
      : `<span>${CONFIG.nombre}</span>`;
  document.getElementById('hero-tagline').innerHTML  =
    `${CONFIG.slogan} — <strong>${CONFIG.envio || 'Pide por WhatsApp'}</strong>.`;

  const heroImg = document.getElementById('hero-img');
  heroImg.src = CONFIG.logo;
  heroImg.alt = CONFIG.nombre;

  const badges = [
    CONFIG.envio         ? `🚚 ${CONFIG.envio}`         : null,
    CONFIG.tiempoEntrega ? `⏱️ ${CONFIG.tiempoEntrega}` : null,
    '💬 Por WhatsApp',
    CONFIG.horario       ? `🕐 ${CONFIG.horario}`       : null,
  ].filter(Boolean);
  document.getElementById('trust-row').innerHTML =
    badges.map(b => `<span class="trust-badge">${b}</span>`).join('');

  document.getElementById('wa-float').href = buildWALink(`Hola, quiero hacer un pedido 😊`);

  document.getElementById('footer-nombre').textContent = CONFIG.nombre;
  document.getElementById('footer-sub').textContent    = `${CONFIG.slogan} · ${CONFIG.ciudad}`;
  document.getElementById('footer-desc').textContent   =
    `Pide por WhatsApp y recibe en casa. ${CONFIG.envio || ''}.`;
  document.getElementById('footer-copy').textContent   =
    `© ${new Date().getFullYear()} ${CONFIG.nombre} · ${CONFIG.ciudad} · Todos los derechos reservados`;

  const svgWA = `<svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>`;

  let waLinks = `<a href="${buildWALink('Hola, quiero hacer un pedido 😊')}" target="_blank" rel="noopener noreferrer" class="wa-contact-btn js-wa-intercept">${svgWA} ${formatPhone(WA_NUMBER)}</a>`;
  if (WA_NUMBER_2) {
    waLinks += `<a href="https://wa.me/${WA_NUMBER_2}?text=${encodeURIComponent('Hola, quiero hacer un pedido 😊')}" target="_blank" rel="noopener noreferrer" class="wa-contact-btn js-wa-intercept">${svgWA} ${formatPhone(WA_NUMBER_2)}</a>`;
  }
  document.getElementById('footer-wa-links').innerHTML = waLinks;

  const infoItems = [
    CONFIG.envio         ? ['🚚', CONFIG.envio]                        : null,
    ['💬', 'Pedidos por WhatsApp'],
    ['📍', CONFIG.ciudad],
    CONFIG.horario       ? ['🕐', CONFIG.horario]                      : null,
    CONFIG.tiempoEntrega ? ['⏱️', `Entrega: ${CONFIG.tiempoEntrega}`]  : null,
  ].filter(Boolean);
  document.getElementById('footer-info').innerHTML =
    infoItems.map(([icon, text]) =>
      `<div class="contact-info-item"><span>${icon}</span><span>${text}</span></div>`
    ).join('');

  document.getElementById('lead-success-sub').textContent =
    `Te enviaremos promos y ofertas especiales de ${CONFIG.nombre} muy pronto 😊`;
}

function formatPhone(num) {
  const n = num.replace(/^\d{2}/, '');
  return n.replace(/(\d{3})(\d{3})(\d{4})/, '$1-$2-$3');
}

// =====================================================================
// RENDER: GALERÍA
// =====================================================================
function renderGaleria() {
  const container = document.getElementById('galeria-scroll');
  if (!container || !CONFIG.galeria?.length) {
    document.getElementById('galeria').style.display = 'none';
    return;
  }
  container.innerHTML = CONFIG.galeria.map((src, i) =>
    `<img src="${src}" alt="${CONFIG.nombre} — foto ${i + 1}"
          style="height:300px;width:auto;border-radius:14px;flex-shrink:0;object-fit:contain;background:#111;scroll-snap-align:start;" />`
  ).join('');
}

// =====================================================================
// RENDER: PROMO DESTACADA EN HERO
// =====================================================================
function renderHeroPromo() {
  const featured = PROMOS.find(p => p.featured);
  if (!featured) return;
  const svgWA = `<svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>`;
  document.getElementById('hero-promo-container').innerHTML = `
    <div class="hero-promo">
      <p class="hero-promo-title">Promo #${featured.number} — ${featured.label}</p>
      <p class="hero-promo-items">${featured.items.join(' &nbsp;·&nbsp; ')}</p>
      <div class="hero-promo-price">$${featured.price}</div>
      <a href="${buildWALink(featured.message)}" target="_blank" rel="noopener noreferrer"
         class="btn-wa js-wa-intercept" style="width:auto;padding:.8rem 1.8rem;">
        ${svgWA} Quiero esta promo
      </a>
    </div>`;
}

// =====================================================================
// RENDER: PROMOCIONES
// =====================================================================
function renderPromos() {
  const container = document.getElementById('promos-grid');
  if (!container) return;
  if (!PROMOS.length) {
    document.getElementById('promos').style.display = 'none';
    return;
  }
  const svgWA = `<svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>`;
  container.innerHTML = PROMOS.map(p => `
    <div class="promo-card${p.featured ? ' featured' : ''}">
      ${p.featured ? '<div class="promo-ribbon">MÁS POPULAR</div>' : ''}
      <div class="promo-badge">Promo #${p.number}</div>
      <p class="promo-label">${p.label}</p>
      <div class="promo-price">$${p.price}</div>
      <ul class="promo-items-list">${p.items.map(i => `<li>✓ ${i}</li>`).join('')}</ul>
      <a href="${buildWALink(p.message)}" target="_blank" rel="noopener noreferrer"
         class="btn-wa js-wa-intercept">${svgWA} Quiero esta promo</a>
    </div>`).join('');
}

// =====================================================================
// RENDER: CATÁLOGO (TABS)
// =====================================================================
function renderCatalogo() {
  const tabsEl   = document.getElementById('menu-tabs');
  const panelsEl = document.getElementById('menu-panels');
  if (!tabsEl || !panelsEl) return;

  const cats = Object.entries(MENU);
  const totalItems = cats.reduce((s, [, c]) => s + c.items.length, 0);
  document.getElementById('catalogo-subtitulo').textContent =
    `${totalItems} opciones disponibles`;

  tabsEl.innerHTML = cats.map(([key, cat], i) =>
    `<button class="tab-btn${i === 0 ? ' active' : ''}" role="tab" data-tab="${key}"
             aria-selected="${i === 0}">${cat.emoji || ''} ${cat.label}</button>`
  ).join('');

  panelsEl.innerHTML = cats.map(([key, cat], i) =>
    `<div id="tab-panel-${key}" class="tab-panel menu-grid${i === 0 ? ' active' : ''}" role="tabpanel">
      ${cat.items.map(item => {
        const variantes  = getVariantes(item);
        const nombre     = item.name || item.nombre || '';
        const desc       = item.description || item.descripcion || item.ingredients || item.ingredientes || '';
        const precioHtml = variantes.map(v =>
          `<span class="price-chip ${v.key}">${v.label !== 'Precio' ? v.label + ' ' : ''}<strong>$${v.price}</strong></span>`
        ).join('');
        return `
          <div class="pizza-card">
            <div class="pizza-card-body">
              <h3 class="pizza-card-name">${nombre}</h3>
              <p class="pizza-card-ingredients">${desc}</p>
            </div>
            <div class="pizza-card-footer">
              <div class="pizza-price-row">${precioHtml}</div>
              <button class="btn-add" onclick="selectItemFromCatalogo('${item.id}','${key}')">
                + Agregar al pedido
              </button>
            </div>
          </div>`;
      }).join('')}
    </div>`
  ).join('');

  if (EXTRAS.length) {
    document.getElementById('extras-info-bar').innerHTML = `
      <div style="margin-top:2rem;padding:1.3rem 1.6rem;background:#fff;border:1.5px dashed var(--border);border-radius:14px;display:flex;flex-wrap:wrap;gap:.8rem;align-items:center;">
        <span style="font-weight:800;color:var(--charcoal);">Extras disponibles:</span>
        ${EXTRAS.map(e =>
          `<span style="background:var(--warm);padding:.25rem .75rem;border-radius:999px;font-size:.85rem;font-weight:700;">${e.label} +$${e.price}</span>`
        ).join('')}
      </div>`;
  }
}

// =====================================================================
// RENDER: SELECT DEL ARMADOR
// =====================================================================
function renderPizzaSelect() {
  const select = document.getElementById('pizza-select');
  if (!select) return;
  select.innerHTML = '<option value="">Elige una opción...</option>';
  Object.entries(MENU).forEach(([tabKey, cat]) => {
    const group = document.createElement('optgroup');
    group.label = `${cat.emoji || ''} ${cat.label}`;
    cat.items.forEach(item => {
      const variantes = getVariantes(item);
      const nombre    = item.name || item.nombre || '';
      const opt = document.createElement('option');
      opt.value = `${tabKey}::${item.id}`;
      opt.textContent = variantes.length === 1 && variantes[0].label === 'Precio'
        ? `${nombre} — $${variantes[0].price}`
        : `${nombre} — $${variantes[0].price}/$${variantes[variantes.length - 1].price}`;
      group.appendChild(opt);
    });
    select.appendChild(group);
  });
}

// =====================================================================
// RENDER: VARIANTES EN ARMADOR
// =====================================================================
function renderVarianteStep(item) {
  const container = document.getElementById('step-variante');
  const variantes = item ? getVariantes(item) : [];

  if (!item || variantes.length <= 1) {
    container.innerHTML = '';
    if (item && variantes.length === 1) {
      orderState.variantKey = variantes[0].key;
    }
    return;
  }

  orderState.variantKey = variantes[0].key;

  container.innerHTML = `
    <div class="step-header">
      <span class="step-number">2</span>
      <span class="step-label">Variante</span>
    </div>
    <div class="size-toggle" role="group">
      ${variantes.map((v, i) =>
        `<button class="size-btn${i === 0 ? ' active' : ''}" data-variant="${v.key}">
          ${v.label}
        </button>`
      ).join('')}
    </div>`;

  container.querySelectorAll('.size-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('.size-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      orderState.variantKey = btn.dataset.variant;
      updateSummary();
    });
  });
}

// =====================================================================
// RENDER: EXTRAS EN ARMADOR
// =====================================================================
function renderExtrasStep() {
  const container = document.getElementById('step-extras');
  if (!EXTRAS.length) { container.innerHTML = ''; return; }

  container.innerHTML = `
    <div class="step-header">
      <span class="step-number">3</span>
      <span class="step-label">Extras (opcional)</span>
    </div>
    <div class="extras-list">
      ${EXTRAS.map(e => `
        <label class="extra-item">
          <input class="extra-checkbox" type="checkbox" value="${e.id}" />
          <span class="extra-item-label">${e.label}</span>
          <span class="extra-item-price">+$${e.price}</span>
        </label>`).join('')}
    </div>`;

  container.querySelectorAll('.extra-checkbox').forEach(cb => {
    cb.addEventListener('change', () => {
      if (cb.checked) { if (!orderState.extras.includes(cb.value)) orderState.extras.push(cb.value); }
      else            { orderState.extras = orderState.extras.filter(e => e !== cb.value); }
      updateSummary();
    });
  });
}

// =====================================================================
// TABS
// =====================================================================
function initTabs() {
  document.getElementById('menu-tabs')?.addEventListener('click', e => {
    const btn = e.target.closest('.tab-btn');
    if (!btn) return;
    const target = btn.dataset.tab;
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`tab-panel-${target}`)?.classList.add('active');
  });
}

// =====================================================================
// ARMADOR
// =====================================================================
function findItem(tabKey, itemId) {
  return MENU[tabKey]?.items.find(i => i.id === itemId) || null;
}

function selectItemFromCatalogo(itemId, tabKey) {
  const item = findItem(tabKey, itemId);
  if (!item) return;
  orderState.item   = item;
  orderState.tabKey = tabKey;
  orderState.extras = [];

  const select = document.getElementById('pizza-select');
  if (select) select.value = `${tabKey}::${itemId}`;

  renderVarianteStep(item);
  renderExtrasStep();
  updateSummary();
  document.getElementById('armar-pedido')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function initPizzaSelect() {
  const select = document.getElementById('pizza-select');
  if (!select) return;
  select.addEventListener('change', () => {
    if (!select.value) {
      orderState.item = null; orderState.tabKey = null;
      renderVarianteStep(null);
      renderExtrasStep();
      updateSummary(); return;
    }
    const [tabKey, itemId] = select.value.split('::');
    const item = findItem(tabKey, itemId);
    if (item) {
      orderState.item   = item;
      orderState.tabKey = tabKey;
      orderState.extras = [];
      renderVarianteStep(item);
      renderExtrasStep();
    }
    updateSummary();
  });
}

function initAddress() {
  if (!CONFIG.tieneEntrega) return;
  const step = document.getElementById('step-address');
  if (step) step.classList.remove('hidden');
  document.getElementById('order-address')?.addEventListener('input', function() {
    orderState.address = this.value.trim();
  });
}

function initNotes() {
  document.getElementById('order-notes')?.addEventListener('input', function() {
    orderState.notes = this.value.trim();
  });
}

function clearOrder() {
  cart.length = 0;
  orderState.item       = null;
  orderState.tabKey     = null;
  orderState.variantKey = null;
  orderState.extras     = [];
  orderState.notes      = '';
  orderState.address    = '';

  const select = document.getElementById('pizza-select');
  if (select) select.value = '';
  document.querySelectorAll('.extra-checkbox').forEach(cb => { cb.checked = false; });
  renderVarianteStep(null);
  renderExtrasStep();

  const ta   = document.getElementById('order-notes');
  const addr = document.getElementById('order-address');
  if (ta)   ta.value   = '';
  if (addr) addr.value = '';

  updateSummary();
}

function initClearBtn() {
  document.getElementById('clear-order-btn')?.addEventListener('click', clearOrder);
}

function initAddToCart() {
  document.getElementById('add-to-cart-btn')?.addEventListener('click', addToCart);
}

// =====================================================================
// SUMMARY
// =====================================================================
function updateSummary() {
  const emptyEl   = document.getElementById('summary-empty');
  const contentEl = document.getElementById('summary-content');
  const sendBtn   = document.getElementById('send-whatsapp-btn');
  const addBtn    = document.getElementById('add-to-cart-btn');
  const cartList  = document.getElementById('cart-items-list');

  if (addBtn) addBtn.disabled = !orderState.item;

  if (cart.length === 0) {
    emptyEl?.classList.remove('hidden');
    contentEl?.classList.add('hidden');
    if (sendBtn) sendBtn.disabled = true;
    return;
  }

  emptyEl?.classList.add('hidden');
  contentEl?.classList.remove('hidden');

  if (cartList) {
    cartList.innerHTML = cart.map(ci => {
      const nombre    = ci.item.name || ci.item.nombre || '';
      const variantes = getVariantes(ci.item);
      const variant   = variantes.find(x => x.key === ci.variantKey) || variantes[0];
      const varLabel  = variant.label !== 'Precio' ? ` (${variant.label})` : '';
      const extrasText = ci.extras.map(id => {
        const e = EXTRAS.find(x => x.id === id);
        return e ? e.label : '';
      }).filter(Boolean).join(', ');

      return `
        <div class="cart-item">
          <div class="cart-item-info">
            <span class="cart-item-name">${nombre}${varLabel}</span>
            ${extrasText ? `<span class="cart-item-extras">${extrasText}</span>` : ''}
          </div>
          <div class="cart-item-right">
            <span class="cart-item-price">$${getCartItemTotal(ci)}</span>
            <button class="cart-item-remove" onclick="removeFromCart(${ci.id})" aria-label="Eliminar">✕</button>
          </div>
        </div>`;
    }).join('');
  }

  document.getElementById('summary-total-price').textContent = `$${getTotal()}`;

  if (sendBtn) {
    sendBtn.disabled = false;
    sendBtn.onclick  = sendToWhatsApp;
  }
}

// =====================================================================
// MODAL — Leads
// =====================================================================
function showLeadModal() {
  document.getElementById('lead-modal-overlay')?.classList.remove('hidden');
  setTimeout(() => document.getElementById('lead-nombre')?.focus(), 150);
}

function resetLeadModal() {
  document.getElementById('lead-form')?.classList.remove('hidden');
  document.getElementById('lead-success')?.classList.add('hidden');
  document.getElementById('lead-delivery')?.classList.add('hidden');
  const skipAddr   = document.getElementById('lead-direccion-skip');
  const skipPickup = document.getElementById('lead-pickup-skip');
  if (skipAddr)   { skipAddr.value = ''; skipAddr.disabled = false; skipAddr.style.opacity = '1'; }
  if (skipPickup) skipPickup.checked = false;
}

function closeLeadModal(openWA = true) {
  document.getElementById('lead-modal-overlay')?.classList.add('hidden');
  resetLeadModal();
  if (openWA) openPendingWA(null, null, null);
}

function initLeadModal() {
  if (!SHEET_URL) return;

  const overlay = document.getElementById('lead-modal-overlay');
  const form    = document.getElementById('lead-form');

  document.getElementById('lead-close-btn')?.addEventListener('click', () => closeLeadModal(true));
  overlay?.addEventListener('click', e => { if (e.target === overlay) closeLeadModal(true); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLeadModal(true); });

  // "No gracias" — si CONFIG.tieneEntrega muestra paso 2 de dirección; si no, cierra
  document.getElementById('lead-skip-btn')?.addEventListener('click', () => {
    if (CONFIG.tieneEntrega) {
      form?.classList.add('hidden');
      document.getElementById('lead-delivery')?.classList.remove('hidden');
      const skipAddr = document.getElementById('lead-direccion-skip');
      if (skipAddr && orderState.address && !skipAddr.value) skipAddr.value = orderState.address;
      setTimeout(() => skipAddr?.focus(), 150);
    } else {
      closeLeadModal(true);
    }
  });

  // Toggle "recoger en local"
  document.getElementById('lead-pickup-skip')?.addEventListener('change', function() {
    const addr = document.getElementById('lead-direccion-skip');
    if (addr) { addr.disabled = this.checked; addr.style.opacity = this.checked ? '.4' : '1'; }
  });

  // Paso 2: continuar con dirección
  document.getElementById('lead-delivery-btn')?.addEventListener('click', () => {
    const recoger = document.getElementById('lead-pickup-skip')?.checked;
    const dirVal  = document.getElementById('lead-direccion-skip')?.value.trim();
    const entrega = recoger ? 'Recoger en el local 🏪' : (dirVal || '');
    document.getElementById('lead-modal-overlay')?.classList.add('hidden');
    resetLeadModal();
    openPendingWA(null, null, null, entrega);
  });

  // Paso 2: continuar sin dirección
  document.getElementById('lead-delivery-skip-btn')?.addEventListener('click', () => {
    closeLeadModal(true);
  });

  // Envío del formulario
  form?.addEventListener('submit', e => {
    e.preventDefault();
    const nombre = document.getElementById('lead-nombre')?.value.trim();
    const numero = document.getElementById('lead-numero')?.value.trim();
    const correo = document.getElementById('lead-correo')?.value.trim();

    let valid = true;
    [['lead-nombre', nombre], ['lead-numero', numero]].forEach(([id, val]) => {
      const el = document.getElementById(id);
      if (!val) { el?.classList.add('error'); valid = false; }
      else       { el?.classList.remove('error'); }
    });
    if (!valid) return;

    const pedidoResumen = cart.length > 0
      ? cart.map(ci => {
          const n = ci.item.name || ci.item.nombre || '';
          return `${n} $${getCartItemTotal(ci)}`;
        }).join(' + ') + ` — Total: $${getTotal()}`
      : '(promo)';
    saveLead(nombre, numero, correo, pedidoResumen);
    openPendingWA(nombre, numero, correo);

    form.classList.add('hidden');
    document.getElementById('lead-success')?.classList.remove('hidden');
    setTimeout(() => closeLeadModal(false), 2800);
  });

  ['lead-nombre', 'lead-numero'].forEach(id => {
    document.getElementById(id)?.addEventListener('input', function() {
      this.classList.remove('error');
    });
  });
}

function initWAInterceptors() {
  document.querySelectorAll('a.js-wa-intercept').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      interceptWALink(link.href);
    });
  });
}

// =====================================================================
// MOBILE NAV
// =====================================================================
function initMobileNav() {
  const toggle  = document.getElementById('nav-toggle');
  const navMenu = document.getElementById('nav-menu');
  if (!toggle || !navMenu) return;
  toggle.addEventListener('click', () => {
    const isOpen = navMenu.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(isOpen));
    toggle.classList.toggle('open', isOpen);
  });
  navMenu.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      navMenu.classList.remove('is-open');
      toggle.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });
}

function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const target = document.querySelector(a.getAttribute('href'));
      if (target) { e.preventDefault(); target.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    });
  });
}

function initHeaderScroll() {
  const header = document.getElementById('header');
  if (!header) return;
  window.addEventListener('scroll', () => {
    header.classList.toggle('scrolled', window.scrollY > 40);
  }, { passive: true });
}

// =====================================================================
// INIT
// =====================================================================
function init() {
  applyConfig();
  renderGaleria();
  renderHeroPromo();
  renderPromos();
  renderCatalogo();
  renderPizzaSelect();
  renderExtrasStep();
  initTabs();
  initPizzaSelect();
  initAddress();
  initNotes();
  initMobileNav();
  initSmoothScroll();
  initHeaderScroll();
  initClearBtn();
  initAddToCart();
  initLeadModal();
  initWAInterceptors();
  updateSummary();
}

init();
