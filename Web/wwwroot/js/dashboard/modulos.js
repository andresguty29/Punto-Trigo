function esVistaCajero(module) {
    return module.key === 'productos' && currentRole === 'Cajas';
}

function renderIframeModule(url) {
    // Limpia lo que haya dejado el modulo anterior (titulo y panel de stock bajo)
    els.tableTitle.textContent = state.module?.name ?? '';
    els.tableStatus.textContent = '';
    document.getElementById('stockAlertPanel')?.remove();
    els.tableWrap.innerHTML = `<iframe src="${url}" class="module-embed-frame"></iframe>`;
}

async function fillTable(module) {
    if (module.key === 'compras') {
        renderIframeModule('/Compra/Historial');
        return;
    }

    if (module.key === 'tiquetes') {
        renderIframeModule('/Tiquete/Historial');
        return;
    }

    if (module.key === 'reportes') {
        renderIframeModule('/Reporte/Dashboard');
        return;
    }

    if (module.key === 'accesos') {
        renderIframeModule('/Acceso/Historial');
        return;
    }

    if (module.key === 'salarios') {
        renderIframeModule('/Planilla/Historial');
        return;
    }

    if (module.key === 'vencimientos') {
        renderIframeModule('/Perdida/Historial');
        return;
    }

    els.tableTitle.textContent = module.table.title;

    if (!module.table.sourceUrl) {
        els.tableStatus.textContent = 'Información local';
        renderTable(module, []);
        return;
    }

    document.getElementById('stockAlertPanel')?.remove();
    if (module.key === 'inventario') NotificationManager.clearSource('stock');
    els.tableStatus.textContent = 'Cargando...';

    try {
        const res = await fetch(module.table.sourceUrl);

        if (res.status === 204) {
            els.tableStatus.textContent = 'Sin registros';
            if (esVistaCajero(module)) { renderProductGrid([]); return; }
            renderTable(module, []);
            return;
        }

        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const data = await res.json();
        els.tableStatus.textContent = 'Actualizado';

        if (module.key === 'inventario' && currentRole === 'Admin') renderStockAlerts(data);

        if (esVistaCajero(module)) {
            renderProductGrid(data.filter(p => p.id_Estado === 1));
            return;
        }

        renderTable(module, mapApiRows(module, data));

    } catch {
        els.tableStatus.textContent = 'Error al cargar datos';
        if (esVistaCajero(module)) { renderProductGrid([]); return; }
        renderTable(module, []);
    }
}

async function renderModule(key) {
    const module = moduleByKey(key);
    state.selected = module.key;
    state.module   = module;

    document.querySelectorAll('.sidebar-item').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.module === module.key);
    });
    abrirGrupoDelModulo(module.key);

    const soloLectura = (module.key === 'inventario' && currentRole === 'Panadero') || esVistaCajero(module) || module.key === 'compras' || module.key === 'tiquetes' || module.key === 'reportes' || module.key === 'accesos' || module.key === 'salarios' || module.key === 'vencimientos';
    const baseUrl = soloLectura ? null : crudRoutes[module.key];
    if (baseUrl && els.createButton) {
        els.createButton.textContent = 'Agregar';
        els.createButton.onclick = () => openModal(`Agregar ${module.name}`, `${baseUrl}/Crear?modal=true`);
        els.createButton.style.display = 'inline-flex';
    } else if (els.createButton) {
        els.createButton.style.display = 'none';
    }

    const imprimirListaBtn = document.getElementById('imprimirListaButton');
    if (imprimirListaBtn) {
        if (module.key === 'produccion' && currentRole === 'Admin') {
            imprimirListaBtn.style.display = 'inline-flex';
            imprimirListaBtn.onclick = () => openModal('Imprimir Lista de Producción', '/Produccion/SeleccionarListaEmpleado?modal=true');
        } else {
            imprimirListaBtn.style.display = 'none';
        }
    }

    els.title.textContent       = module.name;
    els.tag.textContent         = module.tag;
    els.description.textContent = module.description;

    await fillTable(module);
}
