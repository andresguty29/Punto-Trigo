// ── NotificationManager ────────────────────────────
const NotificationManager = (() => {
    const ICONS = { warning: '!', error: '!', info: 'i' };
    let items = [];

    function render() {
        const list  = document.getElementById('notifList');
        const badge = document.getElementById('notifBadge');

        if (items.length === 0) {
            list.innerHTML = '<li class="notif-empty">Sin notificaciones</li>';
            badge.hidden = true;
            return;
        }

        list.innerHTML = items.map((n, i) => `
            <li class="notif-item ${n.type}" data-index="${i}">
                <span class="notif-item-icon">${ICONS[n.type] ?? '•'}</span>
                <div class="notif-item-body">
                    <div class="notif-item-title">${n.title}</div>
                    <div class="notif-item-msg">${n.message}</div>
                </div>
            </li>
        `).join('');

        badge.textContent = items.length;
        badge.hidden = false;
    }

    function add(type, title, message, source = null) {
        items.push({ type, title, message, source });
        render();
    }

    function clearSource(source) {
        items = items.filter(n => n.source !== source);
        render();
    }

    function clearAll() {
        items = [];
        render();
    }

    // Toggle dropdown
    document.getElementById('notifBell').addEventListener('click', e => {
        e.stopPropagation();
        document.getElementById('notifDropdown').classList.toggle('open');
    });

    document.addEventListener('click', e => {
        if (!document.getElementById('notifWrapper').contains(e.target))
            document.getElementById('notifDropdown').classList.remove('open');
    });

    document.getElementById('notifClearAll').addEventListener('click', clearAll);

    return { add, clearSource, clearAll };
})();

async function cargarNotificacionesPanadero() {
    if (currentRole !== 'Panadero' || !currentIdTrabajador) return;

    try {
        const res = await fetch(`${apiBaseUrl}api/Produccion/lista-diaria?Id_Trabajador=${currentIdTrabajador}`);
        if (res.status === 204) return;
        if (!res.ok) return;

        const data = await res.json();
        const pendientes = data.filter(item => !item.realizado);

        if (pendientes.length > 0) {
            NotificationManager.add(
                'info',
                'Producción pendiente',
                `Tienes ${pendientes.length} producción(es) por realizar hoy.`,
                'produccion'
            );
        }
    } catch { /* sin notificacion si falla */ }
}

async function cargarAlertaVencimientos() {
    if (currentRole !== 'Admin') return;

    try {
        const res = await fetch(`${apiBaseUrl}api/Perdida/pendientes`);
        if (res.status === 204) return;
        if (!res.ok) return;

        const data = await res.json();

        if (data.length > 0) {
            NotificationManager.add(
                'warning',
                'Productos vencidos',
                `Hay ${data.length} lote(s) de inventario vencidos pendientes de procesar como pérdida.`,
                'vencimientos'
            );
        }
    } catch { /* sin notificacion si falla */ }
}
