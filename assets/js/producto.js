/* AR Créditos · PÁGINA DE PRODUCTO (producto.html?id=<id>)
   Lee el id de la dirección, busca el producto en assets/data/productos.js y arma la página:
   foto grande, datos, cantidad + "Agregar al carrito", consulta por WhatsApp, anterior / siguiente
   y productos relacionados (mismo tipo primero, después misma categoría). */
(function () {
  const AR = (window.AR = window.AR || {});
  const C = AR.cat;
  const { esc, textoPlazo, textoValor, marcaModelo } = C;
  const { ICON, media, acciones } = AR.ui;
  const $ = (s, r = document) => r.querySelector(s);

  function init() {
    const root = $('#prod');
    if (!root) return;
    const id = new URLSearchParams(location.search).get('id');
    const p = C.porId.get(id);
    if (!p) { $('[data-prod-404]').hidden = false; root.hidden = true; return; }

    const cat = C.catPorId.get(p.categoria);
    const tipo = C.tipoPorId.get(p.tipo);
    const mm = marcaModelo(p);
    let cant = AR.consulta.cantidad(p.id) || 1;

    /* título de la pestaña y descripción para buscadores y para compartir */
    document.title = `${p.nombre} | AR Créditos`;
    const desc = p.descripcion || `${p.nombre} en pagos diarios. Sin anticipo y con entrega en 24 horas.`;
    document.querySelector('meta[name="description"]')?.setAttribute('content', desc);
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', `${p.nombre} | AR Créditos`);
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', desc);

    $('[data-prod-media]').innerHTML = media(p, 960, 960) + (p.imagen ? '' : '<span class="pm__ref">Ilustración de referencia</span>');
    $('[data-prod-crumb]').innerHTML =
      `<a href="catalogo.html">Catálogo</a><span aria-hidden="true">/</span>` +
      `<a href="catalogo.html?categoria=${cat.id}">${esc(cat.nombre)}</a><span aria-hidden="true">/</span>` +
      `<a href="catalogo.html?categoria=${cat.id}&amp;tipo=${tipo.id}">${esc(tipo.nombre)}</a>`;
    $('#prod-title').textContent = p.nombre;
    $('[data-prod-brand]').textContent = mm;
    $('[data-prod-brand]').hidden = !mm;
    $('[data-prod-valor]').textContent = textoValor(p);
    $('[data-prod-valor-dt]').textContent = p.valor ? 'Valor informado' : 'Valor';
    $('[data-prod-plazo]').textContent = textoPlazo(p);
    $('[data-prod-desc]').textContent = p.descripcion || '';
    $('[data-prod-desc]').hidden = !p.descripcion;
    const carac = p.caracteristicas && p.caracteristicas.length ? p.caracteristicas : (p.datos || []);
    $('[data-prod-datos]').innerHTML = carac.map((d) => `<li>${esc(d)}</li>`).join('');
    $('[data-prod-datos-wrap]').hidden = !carac.length;

    /* compra: cantidad, agregar / actualizar, WhatsApp solo este producto */
    function pintarCompra() {
      const n = AR.consulta.cantidad(p.id);
      $('[data-prod-n]').textContent = cant;
      $('[data-prod-menos]').disabled = cant <= 1;
      const add = $('[data-prod-add]');
      add.innerHTML = n ? (n === cant ? `${ICON.check}<span>En el carrito</span>` : `<span>Actualizar cantidad</span>`) : `<span>Agregar al carrito</span>`;
      add.classList.toggle('is-done', n > 0 && n === cant);
      $('[data-prod-ver]').hidden = !n;
      $('[data-prod-wa]').href = AR.whatsapp.url(AR.whatsapp.mensajeProducto(p, cant));
    }
    root.addEventListener('click', (e) => {
      if (e.target.closest('[data-prod-menos]')) { cant = Math.max(1, cant - 1); return pintarCompra(); }
      if (e.target.closest('[data-prod-mas]')) { cant = Math.min(99, cant + 1); return pintarCompra(); }
      if (e.target.closest('[data-prod-add]')) {
        const n = AR.consulta.cantidad(p.id);
        if (!n) AR.consulta.agregar(p.id, cant); else if (n !== cant) AR.consulta.fijar(p.id, cant);
        return pintarCompra();
      }
    });

    /* anterior / siguiente en el orden del catálogo */
    const i = C.productos.indexOf(p);
    const prev = C.productos[i - 1], next = C.productos[i + 1];
    const paso = (el, q) => {
      if (!q) { el.setAttribute('aria-disabled', 'true'); el.removeAttribute('href'); return; }
      el.href = `producto.html?id=${q.id}`;
      el.querySelector('span').textContent = q.nombre;
    };
    paso($('[data-prod-prev]'), prev);
    paso($('[data-prod-next]'), next);

    /* relacionados: mismo tipo, después misma categoría (hasta 4) */
    const mismos = C.productos.filter((q) => q !== p && q.tipo === p.tipo);
    const cerca = C.productos.filter((q) => q !== p && q.tipo !== p.tipo && q.categoria === p.categoria);
    const rel = [...mismos, ...cerca].slice(0, 4);
    const grid = $('[data-prod-rel]');
    const tarjeta = (q) => `<li class="pc${AR.consulta.cantidad(q.id) ? ' is-in' : ''}" data-id="${q.id}">
      <article class="pc__in">
        <div class="pc__media">${media(q)}</div>
        <div class="pc__body">
          <h3 class="pc__name"><a class="pc__link" href="producto.html?id=${q.id}">${esc(q.nombre)}</a></h3>
          <dl class="pc__facts">
            <div class="pc__fact"><dt>Plazo</dt><dd>${esc(textoPlazo(q))}</dd></div>
            <div class="pc__fact pc__fact--value"><dt>${q.valor ? 'Valor informado' : 'Valor'}</dt><dd${q.valor ? ' class="pc__value"' : ''}>${esc(textoValor(q))}</dd></div>
          </dl>
          <div class="pc__actions">${acciones(q)}</div>
        </div>
      </article>
    </li>`;
    grid.innerHTML = rel.map(tarjeta).join('');
    $('[data-prod-rel-wrap]').hidden = !rel.length;
    grid.addEventListener('click', (e) => {
      const li = e.target.closest('.pc'); if (!li) return;
      if (e.target.closest('[data-add]')) { AR.consulta.agregar(li.dataset.id); return; }
      const q = e.target.closest('[data-q]');
      if (q) AR.consulta.fijar(li.dataset.id, AR.consulta.cantidad(li.dataset.id) + Number(q.dataset.q));
    });

    /* si el carrito cambia (desde acá, el panel u otra pestaña) */
    AR.consulta.on((d) => {
      pintarCompra();
      const ids = d && d.id ? [d.id] : rel.map((q) => q.id);
      ids.forEach((qid) => {
        const li = grid.querySelector(`.pc[data-id="${qid}"]`); if (!li) return;
        li.classList.toggle('is-in', AR.consulta.cantidad(qid) > 0);
        li.querySelector('.pc__actions').innerHTML = acciones(C.porId.get(qid));
      });
    });

    pintarCompra();
    root.hidden = false;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
