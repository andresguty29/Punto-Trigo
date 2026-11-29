// ── Carrito de venta (Cajero) ──────────────────────────
const catalogoProductos = {};
let carrito = [];

function agregarAlCarrito(idProducto) {
    const producto = catalogoProductos[idProducto];
    if (!producto) return;

    const enCarrito = carrito.find(i => i.id === idProducto);
    const cantidadActual = enCarrito ? enCarrito.cantidad : 0;

    if (cantidadActual + 1 > (producto.stock_Actual ?? 0)) {
        showToast(`No hay más stock disponible de "${producto.nombre_Producto}".`, 'error');
        return;
    }

    if (enCarrito) {
        enCarrito.cantidad++;
    } else {
        carrito.push({
            id: idProducto,
            nombre: producto.nombre_Producto,
            precio: producto.precio_Venta,
            cantidad: 1
        });
    }

    renderCarritoFlotante();
    renderCarritoModal();
    showToast(`"${producto.nombre_Producto}" agregado al carrito.`, 'success');
}

function cambiarCantidadCarrito(idProducto, delta) {
    const item = carrito.find(i => i.id === idProducto);
    if (!item) return;

    const producto = catalogoProductos[idProducto];
    const nuevaCantidad = item.cantidad + delta;

    if (nuevaCantidad <= 0) {
        carrito = carrito.filter(i => i.id !== idProducto);
    } else if (producto && nuevaCantidad > (producto.stock_Actual ?? 0)) {
        showToast('No hay más stock disponible.', 'error');
        return;
    } else {
        item.cantidad = nuevaCantidad;
    }

    renderCarritoFlotante();
    renderCarritoModal();
}

function quitarDelCarrito(idProducto) {
    carrito = carrito.filter(i => i.id !== idProducto);
    renderCarritoFlotante();
    renderCarritoModal();
}

function totalCarrito() {
    return carrito.reduce((sum, i) => sum + (i.precio * i.cantidad), 0);
}

function renderCarritoFlotante() {
    const btn = document.getElementById('cartFloatButton');
    if (!btn) return;

    const cantidadTotal = carrito.reduce((sum, i) => sum + i.cantidad, 0);

    if (currentRole === 'Cajas' && cantidadTotal > 0) {
        btn.style.display = 'flex';
        document.getElementById('cartFloatCount').textContent = cantidadTotal;
        document.getElementById('cartFloatTotal').textContent = `₡${totalCarrito().toLocaleString('es-CR')}`;
    } else {
        btn.style.display = 'none';
    }
}

function renderCarritoModal() {
    const lista = document.getElementById('cartItemsList');
    if (!lista) return;

    if (carrito.length === 0) {
        lista.innerHTML = `<div class="empty-state">El carrito está vacío.</div>`;
    } else {
        lista.innerHTML = carrito.map(i => `
            <div class="cart-item-row">
                <div class="cart-item-nombre">${i.nombre}</div>
                <div class="cart-item-controls">
                    <button type="button" class="mf-btn mf-btn-secondary cart-qty-btn" data-id="${i.id}" data-delta="-1">−</button>
                    <span class="cart-item-cantidad">${i.cantidad}</span>
                    <button type="button" class="mf-btn mf-btn-secondary cart-qty-btn" data-id="${i.id}" data-delta="1">+</button>
                </div>
                <div class="cart-item-subtotal">₡${(i.precio * i.cantidad).toLocaleString('es-CR')}</div>
                <button type="button" class="mf-btn mf-btn-danger cart-quitar-btn" data-id="${i.id}">Quitar</button>
            </div>
        `).join('');

        lista.querySelectorAll('.cart-qty-btn').forEach(btn => {
            btn.addEventListener('click', () => cambiarCantidadCarrito(btn.dataset.id, parseInt(btn.dataset.delta, 10)));
        });
        lista.querySelectorAll('.cart-quitar-btn').forEach(btn => {
            btn.addEventListener('click', () => quitarDelCarrito(btn.dataset.id));
        });
    }

    document.getElementById('cartTotalMonto').textContent = `₡${totalCarrito().toLocaleString('es-CR')}`;
    document.getElementById('cartErrorBanner').style.display = 'none';
    document.getElementById('cartResultadoBox').style.display = 'none';
    document.getElementById('cartResultadoBox').innerHTML = '';
}

let clienteSeleccionado = null;

document.getElementById('cartFloatButton')?.addEventListener('click', () => {
    renderCarritoModal();
    document.getElementById('cartModal').classList.add('show');
});

document.getElementById('closeCartModal')?.addEventListener('click', () => {
    document.getElementById('cartModal').classList.remove('show');
});

document.getElementById('cartModal')?.addEventListener('click', e => {
    if (e.target === document.getElementById('cartModal')) {
        document.getElementById('cartModal').classList.remove('show');
    }
});

document.getElementById('cartVaciarBtn')?.addEventListener('click', () => {
    if (carrito.length === 0) return;
    carrito = [];
    clienteSeleccionado = null;
    document.getElementById('cartCedulaInput').value = '';
    document.getElementById('cartClienteResultado').textContent = '';
    renderCarritoFlotante();
    renderCarritoModal();
});

document.getElementById('cartBuscarClienteBtn')?.addEventListener('click', async () => {
    const cedula = document.getElementById('cartCedulaInput').value.trim();
    const resultadoEl = document.getElementById('cartClienteResultado');

    if (!cedula) {
        clienteSeleccionado = null;
        resultadoEl.textContent = 'Se emitirá a nombre de Receptor Genérico.';
        return;
    }

    try {
        const res = await fetch(`/Venta/BuscarCliente?cedula=${encodeURIComponent(cedula)}`);
        const data = await res.json();

        if (data.encontrado) {
            clienteSeleccionado = data.id;
            resultadoEl.textContent = `Cliente encontrado: ${data.nombre}`;
            resultadoEl.style.color = 'var(--pt-blue-800)';
        } else {
            clienteSeleccionado = null;
            resultadoEl.textContent = 'No se encontró un cliente con esa cédula. Se emitirá a nombre de Receptor Genérico.';
            resultadoEl.style.color = 'var(--pt-gold-600)';
        }
    } catch {
        clienteSeleccionado = null;
        resultadoEl.textContent = 'No se pudo buscar el cliente. Se emitirá a nombre de Receptor Genérico.';
    }
});

// Alerta central que confirma la venta
function mostrarVentaExitosa(total, pendienteEnvio) {
    const detalle = `Total: ₡${(total ?? 0).toLocaleString('es-CR')}`;
    document.getElementById('ventaExitosaDetalle').textContent = pendienteEnvio
        ? `${detalle} — Pendiente de envío a Hacienda`
        : detalle;
    document.getElementById('ventaExitosa').classList.add('show');
    document.getElementById('ventaExitosaAceptar').focus();
}

document.getElementById('ventaExitosaAceptar')?.addEventListener('click', () => {
    document.getElementById('ventaExitosa').classList.remove('show');
});

document.getElementById('cartConfirmarBtn')?.addEventListener('click', async () => {
    if (carrito.length === 0) {
        showToast('El carrito está vacío.', 'error');
        return;
    }

    const payload = {
        Id_Cliente: clienteSeleccionado,
        SimularFallo: document.getElementById('cartSimularFallo').checked,
        Detalles: carrito.map(i => ({
            Id_Producto: i.id,
            Cantidad: i.cantidad,
            Precio_Unitario: i.precio
        }))
    };

    const errorBanner = document.getElementById('cartErrorBanner');
    const resultadoBox = document.getElementById('cartResultadoBox');
    errorBanner.style.display = 'none';
    resultadoBox.style.display = 'none';

    try {
        const res = await fetch('/Venta/Cobrar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const data = await res.json();

        if (!data.ok) {
            errorBanner.textContent = data.mensaje || 'No se pudo completar la venta.';
            errorBanner.style.display = 'block';
            return;
        }

        // Vacia el carrito en pantalla antes de mostrar el resultado
        carrito = [];
        renderCarritoModal();

        const estadoTexto = data.estado === 'Emitido' ? 'Emitido correctamente' : 'Guardado localmente (pendiente de envío a Hacienda)';
        resultadoBox.innerHTML = `
            <div class="cart-resultado-ok">
                <p><strong>Venta registrada.</strong></p>
                <p>Consecutivo: ${data.consecutivo}</p>
                <p>Estado: ${estadoTexto}</p>
                <p>Cliente: ${data.nombreCliente}</p>
                <p>Total: ₡${(data.montoTotal ?? 0).toLocaleString('es-CR')}</p>
                <div style="display:flex; gap:8px; margin-top:8px;">
                    <a href="/Tiquete/Detalle/${data.idTiquete}" target="_blank" class="mf-btn mf-btn-secondary">Ver recibo</a>
                    ${data.estado !== 'Emitido' ? `<button type="button" class="mf-btn mf-btn-primary" id="cartReintentarBtn" data-id="${data.idTiquete}">Reintentar envío</button>` : ''}
                </div>
            </div>
        `;
        resultadoBox.style.display = 'block';

        document.getElementById('cartReintentarBtn')?.addEventListener('click', async () => {
            const id = document.getElementById('cartReintentarBtn').dataset.id;
            const r = await fetch(`/Venta/Reintentar?idTiquete=${id}`, { method: 'POST' });
            const rData = await r.json();
            showToast(rData.ok ? 'Envío reintentado correctamente.' : (rData.mensaje || 'No se pudo reintentar.'), rData.ok ? 'success' : 'error');
            if (rData.ok) document.getElementById('cartReintentarBtn').remove();
        });

        clienteSeleccionado = null;
        document.getElementById('cartCedulaInput').value = '';
        document.getElementById('cartClienteResultado').textContent = '';
        renderCarritoFlotante();

        // Refresca el catalogo para reflejar el stock ya descontado
        if (state.module) await fillTable(state.module);

        // Se muestra al final para que la recarga del catalogo no le quite el foco
        mostrarVentaExitosa(data.montoTotal, data.estado !== 'Emitido');

    } catch {
        errorBanner.textContent = 'No se pudo comunicar con el servidor. Intenta de nuevo.';
        errorBanner.style.display = 'block';
    }
});
