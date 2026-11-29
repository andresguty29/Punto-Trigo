// ── Tabla ──────────────────────────────────────────────
function moduleByKey(key) {
    return modules.find(m => m.key === key) ?? modules[0];
}

function badgeClass(value) {
    const v = String(value).toLowerCase();
    if (['activo', 'conectado', 'online', 'realizado'].some(x => v.includes(x))) return 'badge badge-ok';
    if (['pendiente', 'sin'].some(x => v.includes(x)))              return 'badge badge-warn';
    if (['inactivo', 'anulado', 'error'].some(x => v.includes(x)))  return 'badge badge-danger';
    return '';
}

function estadoTexto(valor) {
    if (valor === undefined || valor === null) return '-';
    return valor === 1 ? 'Activo' : 'Inactivo';
}

function mapApiRows(module, data) {
    switch (module.key) {
        case 'productos': {
            const defaultImg = '/images/productos/no-imagen.svg';
            return data.map(item => {
                const src = item.imagen_Path || defaultImg;
                const imgHtml = `<img src="${src}" class="producto-thumb" alt="${item.nombre_Producto ?? ''}" onerror="this.src='${defaultImg}'">`;
                return {
                    id: item.id_Producto,
                    cells: [
                        imgHtml,
                        item.codigo ?? '-',
                        item.nombre_Producto ?? '-',
                        item.nombre_Proveedor ?? 'Sin proveedor',
                        `₡${(item.precio_Venta ?? 0).toLocaleString('es-CR')}`,
                        String(item.stock_Actual ?? 0),
                        estadoTexto(item.id_Estado)
                    ]
                };
            });
        }
        case 'proveedores':
            return data.map(item => ({
                id: item.id_Proveedor,
                cells: [
                    item.identificacion_Proveedor ?? '-',
                    item.nombre_Proveedor ?? '-',
                    item.telefono_Proveedor ?? '-',
                    item.correo_Proveedor ?? '-',
                    estadoTexto(item.id_Estado)
                ]
            }));
        case 'usuarios':
            return data.map(item => ({
                id: item.id_Usuario,
                cells: [
                    item.nombre_Usuario ?? '-',
                    item.nombre_Trabajador ?? '-',
                    estadoTexto(item.id_Estado)
                ]
            }));
        case 'planilla':
            return data.map(item => ({
                id: item.id_Trabajador,
                cells: [
                    item.cedula ?? '-',
                    item.nombre_Completo ?? '-',
                    item.nombre_Puesto ?? '-',
                    estadoTexto(item.id_Estado)
                ]
            }));
        case 'puestos':
            return data.map(item => ({
                id: item.id_Puesto,
                cells: [
                    item.nombre_Puesto ?? '-',
                    estadoTexto(item.id_Estado)
                ]
            }));
        case 'clientes':
            return data.map(item => ({
                id: item.id_Cliente,
                cells: [
                    item.cedula ?? '-',
                    item.nombre_Completo ?? '-',
                    item.correo_Cliente ?? '-',
                    item.telefono_Cliente ?? '-',
                    estadoTexto(item.id_Estado)
                ]
            }));
        case 'inventario':
            if (currentRole === 'Panadero') {
                return data
                    .filter(item => item.id_Estado === 1)
                    .map(item => ({
                        id: item.id_Inventario,
                        cells: [
                            item.nombre ?? '-',
                            item.unidad ?? '-',
                            String(item.stock_Actual ?? 0),
                            String(item.stock_Minimo ?? 0)
                        ]
                    }));
            }
            return data.map(item => ({
                id: item.id_Inventario,
                cells: [
                    item.nombre ?? '-',
                    item.unidad ?? '-',
                    String(item.stock_Actual ?? 0),
                    String(item.stock_Minimo ?? 0),
                    item.nombre_Proveedor ?? 'Sin proveedor',
                    estadoTexto(item.id_Estado)
                ]
            }));
        case 'produccion':
            return data.map(item => ({
                id: item.id_Asignacion,
                cells: [
                    item.nombre_Trabajador ?? '-',
                    item.nombre_Producto ?? '-',
                    String(item.cantidad_Diaria ?? 0),
                    item.realizado ? 'Realizado' : 'Pendiente',
                    'Activo'
                ]
            }));
        default:
            return (module.table.rows ?? []).map(cells => ({ id: null, cells }));
    }
}

function renderStockAlerts(data) {
    const existing = document.getElementById('stockAlertPanel');
    if (existing) existing.remove();

    const bajoMinimo = data.filter(i => (i.stock_Actual ?? 0) <= (i.stock_Minimo ?? 0) && i.stock_Minimo > 0);

    bajoMinimo.forEach(i => {
        NotificationManager.add(
            'warning',
            `Stock bajo: ${i.nombre}`,
            `Actual: ${i.stock_Actual} ${i.unidad ?? ''} — Mínimo: ${i.stock_Minimo}`,
            'stock'
        );
    });

    if (bajoMinimo.length === 0) return;

    const rows = bajoMinimo.map(i => `
        <div class="stock-alert-row">
            <span class="stock-alert-name">${i.nombre ?? '-'}</span>
            <span class="stock-alert-values">
                <span class="chip-stock">${i.stock_Actual} ${i.unidad ?? ''}</span>
                <span class="chip-min">mín. ${i.stock_Minimo}</span>
            </span>
        </div>
    `).join('');

    const panel = document.createElement('div');
    panel.id = 'stockAlertPanel';
    panel.className = 'stock-alert-panel';
    panel.innerHTML = `
        <div class="stock-alert-title">Stock bajo minimo (${bajoMinimo.length})</div>
        <div class="stock-alert-body">${rows}</div>
    `;

    document.getElementById('moduleHeader').appendChild(panel);
}

function renderTable(module, rows) {
    currentRows = rows;
    selectedStatus = 'activo';
    currentPage = 1;
    renderPagedTable(module);
}

function applyStatusFilter(module) {
    const soloLectura = module && module.key === 'inventario' && currentRole === 'Panadero';

    filteredRows = (soloLectura || selectedStatus === 'todos')
        ? currentRows
        : currentRows.filter(row =>
            row.cells.some(cell => String(cell).toLowerCase() === selectedStatus)
          );
}

function renderPagedTable(module) {
    applyStatusFilter(module);

    const start      = (currentPage - 1) * pageSize;
    const pageRows   = filteredRows.slice(start, start + pageSize);
    const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
    const soloLectura = module.key === 'inventario' && currentRole === 'Panadero';
    const baseUrl    = soloLectura ? null : crudRoutes[module.key];

    // columnas de puestos no incluye ID en la vista
    const columns = module.key === 'puestos'
        ? ['Puesto', 'Estado']
        : soloLectura
            ? ['Nombre', 'Unidad', 'Stock actual', 'Stock mínimo']
            : module.table.columns;

    const head = columns.map(c => `<th>${c}</th>`).join('');
    const actionsHead = baseUrl ? '<th>Acciones</th>' : '';

    const body = pageRows.map(row => {
        const cells = row.cells.map(cell => {
            const cls = badgeClass(cell);
            return `<td>${cls ? `<span class="${cls}">${cell}</span>` : cell}</td>`;
        }).join('');

        const activo = row.cells.some(c => String(c).toLowerCase() === 'activo');
        const esInventario = module.key === 'inventario';
        const esProduccion = module.key === 'produccion';
        const esPlanilla = module.key === 'planilla';
        const actionsCell = baseUrl && row.id ? `
            <td>
                <button class="row-btn row-btn-edit" data-id="${row.id}" data-module="${module.key}">Editar</button>
                ${esInventario ? `<button class="row-btn row-btn-movimiento" data-id="${row.id}" data-module="${module.key}">Registrar movimiento</button>` : ''}
                ${esInventario ? `<button class="row-btn row-btn-historial" data-id="${row.id}" data-module="${module.key}">Ver historial</button>` : ''}
                ${esProduccion ? `<button class="row-btn row-btn-imprimir" data-id="${row.id}">Imprimir receta</button>` : ''}
                ${esPlanilla ? `<button class="row-btn row-btn-pago" data-id="${row.id}">Configurar pago</button>` : ''}
                ${esPlanilla ? `<button class="row-btn row-btn-vacaciones" data-id="${row.id}">Vacaciones</button>` : ''}
                ${esPlanilla ? `<button class="row-btn row-btn-asistencia" data-id="${row.id}">Asistencia</button>` : ''}
                ${esPlanilla ? `<button class="row-btn row-btn-prestamos" data-id="${row.id}">Préstamos</button>` : ''}
                ${esPlanilla ? `<button class="row-btn row-btn-horasextra" data-id="${row.id}">Horas extra</button>` : ''}
                ${esPlanilla ? `<button class="row-btn row-btn-detallepago" data-id="${row.id}">Generar detalle de pago</button>` : ''}
                ${activo
                    ? `<button class="row-btn row-btn-delete" data-id="${row.id}" data-module="${module.key}" data-activo="true">Desactivar registro</button>`
                    : `<button class="row-btn row-btn-activate" data-id="${row.id}" data-module="${module.key}" data-activo="false">Reactivar registro</button>`
                }
            </td>` : '';

        return `<tr>${cells}${actionsCell}</tr>`;
    }).join('');

    els.tableWrap.innerHTML = `
        ${soloLectura ? '' : `
        <div class="table-tools">
            <select id="statusFilter">
                <option value="todos">Todos</option>
                <option value="activo">Activos</option>
                <option value="inactivo">Inactivos</option>
            </select>
        </div>`}

        ${filteredRows.length
            ? `<table class="data-table">
                <thead><tr>${head}${actionsHead}</tr></thead>
                <tbody>${body}</tbody>
               </table>`
            : `<div class="empty-state">${module.table.emptyMessage ?? 'Sin datos.'}</div>`
        }

        <div class="pagination">
            <button id="prevPage" ${currentPage === 1 ? 'disabled' : ''}>Anterior</button>
            <span>Página ${currentPage} de ${totalPages}</span>
            <button id="nextPage" ${currentPage === totalPages ? 'disabled' : ''}>Siguiente</button>
        </div>
    `;

    const statusFilterEl = document.getElementById('statusFilter');
    if (statusFilterEl) statusFilterEl.value = selectedStatus;
    statusFilterEl?.addEventListener('change', e => {
        selectedStatus = e.target.value;
        currentPage = 1;
        renderPagedTable(module);
    });
    document.getElementById('prevPage')?.addEventListener('click', () => {
        if (currentPage > 1) { currentPage--; renderPagedTable(module); }
    });
    document.getElementById('nextPage')?.addEventListener('click', () => {
        if (currentPage < totalPages) { currentPage++; renderPagedTable(module); }
    });

    els.tableWrap.querySelectorAll('.row-btn-movimiento').forEach(btn => {
        btn.addEventListener('click', () => {
            openModal('Registrar Movimiento', `${crudRoutes[btn.dataset.module]}/Movimiento/${btn.dataset.id}?modal=true`);
        });
    });

    els.tableWrap.querySelectorAll('.row-btn-historial').forEach(btn => {
        btn.addEventListener('click', () => {
            openModal('Historial de Movimientos', `${crudRoutes[btn.dataset.module]}/Historial/${btn.dataset.id}?modal=true`);
        });
    });

    els.tableWrap.querySelectorAll('.row-btn-imprimir').forEach(btn => {
        btn.addEventListener('click', () => {
            window.open(`/Produccion/Imprimir/${btn.dataset.id}`, '_blank');
        });
    });

    els.tableWrap.querySelectorAll('.row-btn-pago').forEach(btn => {
        btn.addEventListener('click', () => {
            openModal('Configurar Tipo de Pago', `/Trabajador/ConfigurarPago/${btn.dataset.id}?modal=true`);
        });
    });

    els.tableWrap.querySelectorAll('.row-btn-vacaciones').forEach(btn => {
        btn.addEventListener('click', () => {
            window.open(`/Trabajador/Vacaciones/${btn.dataset.id}`, '_blank');
        });
    });

    els.tableWrap.querySelectorAll('.row-btn-asistencia').forEach(btn => {
        btn.addEventListener('click', () => {
            window.open(`/Trabajador/Asistencia/${btn.dataset.id}`, '_blank');
        });
    });

    els.tableWrap.querySelectorAll('.row-btn-prestamos').forEach(btn => {
        btn.addEventListener('click', () => {
            window.open(`/Trabajador/Prestamos/${btn.dataset.id}`, '_blank');
        });
    });

    els.tableWrap.querySelectorAll('.row-btn-horasextra').forEach(btn => {
        btn.addEventListener('click', () => {
            window.open(`/Trabajador/HorasExtra/${btn.dataset.id}`, '_blank');
        });
    });

    els.tableWrap.querySelectorAll('.row-btn-detallepago').forEach(btn => {
        btn.addEventListener('click', () => {
            openModal('Generar Detalle de Pago', `/Trabajador/GenerarDetallePago/${btn.dataset.id}?modal=true`);
        });
    });

    els.tableWrap.querySelectorAll('.row-btn-edit').forEach(btn => {
        btn.addEventListener('click', () => {
            openModal(`Editar ${module.name}`, `${crudRoutes[btn.dataset.module]}/Editar/${btn.dataset.id}?modal=true`);
        });
    });

    els.tableWrap.querySelectorAll('.row-btn-delete').forEach(btn => {
        btn.addEventListener('click', async () => {
            const ok = await showConfirm(`¿Estás seguro de que deseas desactivar este registro de ${module.name}?`, 'Sí, desactivar');
            if (!ok) return;

            try {
                await fetch(`${crudRoutes[btn.dataset.module]}/Eliminar/${btn.dataset.id}`);
                showToast(`Registro de ${module.name} desactivado correctamente.`, 'success');
            } catch {
                showToast('No se pudo desactivar el registro. Intenta de nuevo.', 'error');
            }

            await fillTable(module);
        });
    });

    els.tableWrap.querySelectorAll('.row-btn-activate').forEach(btn => {
        btn.addEventListener('click', async () => {
            const ok = await showConfirm(`¿Deseas reactivar este registro de ${module.name}?`, 'Sí, activar', 'activate');
            if (!ok) return;

            try {
                await fetch(`${crudRoutes[btn.dataset.module]}/Activar/${btn.dataset.id}`);
                showToast(`Registro de ${module.name} activado correctamente.`, 'success');
            } catch {
                showToast('No se pudo activar el registro. Intenta de nuevo.', 'error');
            }

            await fillTable(module);
        });
    });
}
