let productosCajeroCompletos = [];
let paginaCajero = 1;

function renderProductGrid(productos) {
    productos.forEach(p => { catalogoProductos[p.id_Producto] = p; });
    productosCajeroCompletos = productos;

    els.tableWrap.innerHTML = `
        <div class="pos-buscador">
            <input type="text" id="posBuscador" class="mf-input" placeholder="Buscar por código o nombre..." autocomplete="off" />
        </div>
        <div id="posGridContenedor"></div>
    `;

    const inputBuscador = document.getElementById('posBuscador');
    inputBuscador.addEventListener('input', () => {
        paginaCajero = 1;
        renderTarjetasProducto(productos, inputBuscador.value);
    });

    paginaCajero = 1;
    renderTarjetasProducto(productos, '');
    inputBuscador.focus();
}

function renderTarjetasProducto(productos, filtro) {
    const defaultImg = '/images/productos/no-imagen.svg';
    const contenedor = document.getElementById('posGridContenedor');
    const texto = filtro.trim().toLowerCase();

    const filtrados = texto
        ? productos.filter(p =>
            (p.codigo ?? '').toLowerCase().includes(texto) ||
            (p.nombre_Producto ?? '').toLowerCase().includes(texto))
        : productos;

    if (!filtrados.length) {
        contenedor.innerHTML = `<div class="empty-state">${texto ? 'No se encontraron productos que coincidan con la búsqueda.' : 'No hay productos disponibles.'}</div>`;
        return;
    }

    const totalPaginas = Math.ceil(filtrados.length / pageSize);
    const inicio = (paginaCajero - 1) * pageSize;

    const tarjetas = filtrados.slice(inicio, inicio + pageSize).map(p => {
        const src = p.imagen_Path || defaultImg;
        const sinStock = (p.stock_Actual ?? 0) <= 0;
        return `
            <div class="pos-card ${sinStock ? 'pos-card-sin-stock' : ''}" data-id="${p.id_Producto}" title="${sinStock ? 'Sin stock disponible' : 'Click para agregar al carrito'}">
                <div class="pos-card-img-wrap">
                    <img src="${src}" alt="${p.nombre_Producto ?? ''}" class="pos-card-img" onerror="this.src='${defaultImg}'">
                </div>
                <div class="pos-card-info">
                    ${p.codigo ? `<div class="pos-card-codigo">${p.codigo}</div>` : ''}
                    <div class="pos-card-nombre">${p.nombre_Producto ?? '-'}</div>
                    <div class="pos-card-precio">₡${(p.precio_Venta ?? 0).toLocaleString('es-CR')}</div>
                    <div class="pos-card-stock">${sinStock ? 'Sin stock' : `Stock: ${p.stock_Actual}`}</div>
                </div>
            </div>`;
    }).join('');

    const paginacion = totalPaginas > 1 ? `
        <div class="pagination">
            <button type="button" id="posAnterior" ${paginaCajero === 1 ? 'disabled' : ''}>Anterior</button>
            <span>Página ${paginaCajero} de ${totalPaginas}</span>
            <button type="button" id="posSiguiente" ${paginaCajero === totalPaginas ? 'disabled' : ''}>Siguiente</button>
        </div>` : '';

    contenedor.innerHTML = `<div class="pos-grid">${tarjetas}</div>${paginacion}`;

    const irAPagina = pagina => {
        paginaCajero = pagina;
        renderTarjetasProducto(productos, filtro);
    };
    document.getElementById('posAnterior')?.addEventListener('click', () => irAPagina(paginaCajero - 1));
    document.getElementById('posSiguiente')?.addEventListener('click', () => irAPagina(paginaCajero + 1));

    if (currentRole === 'Cajas') {
        contenedor.querySelectorAll('.pos-card:not(.pos-card-sin-stock)').forEach(card => {
            card.addEventListener('click', () => agregarAlCarrito(card.dataset.id));
        });
    }
}
