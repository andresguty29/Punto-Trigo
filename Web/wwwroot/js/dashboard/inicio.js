// ── Eventos globales ───────────────────────────────────
els.sidebar.addEventListener('click', e => {
    const headerBtn = e.target.closest('.sidebar-group-header');
    if (headerBtn) {
        headerBtn.closest('.sidebar-group').classList.toggle('open');
        return;
    }

    const btn = e.target.closest('[data-module]');
    if (!btn) return;

    if (btn.dataset.module === 'mi_produccion') {
        window.location.href = '/Produccion/MiLista';
        return;
    }

    renderModule(btn.dataset.module);
});

function abrirGrupoDelModulo(key) {
    const btn = els.sidebar.querySelector(`[data-module="${key}"]`);
    const grupo = btn?.closest('.sidebar-group');
    grupo?.classList.add('open');
}

sidebarUi.toggle?.addEventListener('click', () => {
    sidebarHidden = !sidebarHidden;
    persistSidebarState();
    applySidebarState();
});

sidebarUi.backdrop?.addEventListener('click', () => {
    sidebarHidden = true;
    persistSidebarState();
    applySidebarState();
});

document.getElementById('closeCrudModal')?.addEventListener('click', closeModal);

document.getElementById('crudModal')?.addEventListener('click', e => {
    if (e.target === document.getElementById('crudModal')) closeModal();
});

window.addEventListener('message', async e => {
    if (e.data === 'crud-success' && state.module) {
        closeModal();
        await fillTable(state.module);
        showToast(`${state.module.name} guardado correctamente.`, 'success');
    }
});

applySidebarState();
mostrarBienvenida();
cargarNotificacionesPanadero();
cargarAlertaVencimientos();
