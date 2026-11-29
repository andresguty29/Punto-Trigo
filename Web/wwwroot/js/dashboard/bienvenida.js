function mostrarBienvenida() {
    state.selected = null;
    state.module = null;

    document.querySelectorAll('.sidebar-item').forEach(btn => btn.classList.remove('active'));

    if (els.createButton) els.createButton.style.display = 'none';
    const imprimirListaBtn = document.getElementById('imprimirListaButton');
    if (imprimirListaBtn) imprimirListaBtn.style.display = 'none';

    const nombreUsuario = document.querySelector('.avatar-dropdown-name')?.textContent?.trim() ?? '';
    const fechaHoy = new Date().toLocaleDateString('es-CR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const rolTexto = { Admin: 'Administrador', Cajas: 'Cajero', Panadero: 'Panadero' }[currentRole] ?? currentRole;

    els.title.textContent = 'Bienvenido a Punto Trigo';
    els.tag.textContent = '';
    els.description.textContent = '';
    els.tableTitle.textContent = '';
    els.tableStatus.textContent = '';

    els.tableWrap.innerHTML = `
        <div class="welcome-screen">
            <div class="welcome-icon">🥖</div>
            <div class="welcome-title">Hola, ${nombreUsuario}</div>
            <div class="welcome-subtitle">Selecciona un módulo del menú para comenzar a trabajar.</div>
            <div class="welcome-cards">
                <div class="welcome-card">
                    <div class="welcome-card-label">Rol</div>
                    <div class="welcome-card-value">${rolTexto}</div>
                </div>
                <div class="welcome-card">
                    <div class="welcome-card-label">Fecha</div>
                    <div class="welcome-card-value" style="text-transform:capitalize;">${fechaHoy}</div>
                </div>
            </div>
        </div>
    `;
}

document.getElementById('brandHomeLink')?.addEventListener('click', () => {
    mostrarBienvenida();
});
