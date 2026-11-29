// ── Toast ──────────────────────────────────────────────
let toastTimer;
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast toast-${type} show`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 3500);
}

// ── Confirm personalizado ──────────────────────────────
function showConfirm(message, okLabel = 'Confirmar', okStyle = 'danger') {
    return new Promise(resolve => {
        const overlay = document.getElementById('confirmOverlay');
        const okBtn   = document.getElementById('confirmOk');
        document.getElementById('confirmMsg').textContent = message;
        okBtn.textContent = okLabel;
        okBtn.className = `mf-btn mf-btn-${okStyle}`;
        overlay.classList.add('show');

        const ok     = document.getElementById('confirmOk');
        const cancel = document.getElementById('confirmCancel');

        function cleanup(result) {
            overlay.classList.remove('show');
            ok.replaceWith(ok.cloneNode(true));
            cancel.replaceWith(cancel.cloneNode(true));
            resolve(result);
        }

        document.getElementById('confirmOk').addEventListener('click', () => cleanup(true));
        document.getElementById('confirmCancel').addEventListener('click', () => cleanup(false));
    });
}

// ── Modal ──────────────────────────────────────────────
function openModal(title, url) {
    const frame = document.getElementById('crudModalFrame');
    document.getElementById('crudModalTitle').textContent = title;
    frame.style.height = '200px';
    frame.src = url;

    frame.onload = () => {
        const ajustarAltura = () => {
            try {
                const h = frame.contentDocument?.body?.scrollHeight;
                if (h) frame.style.height = h + 'px';
            } catch (_) { frame.style.height = '360px'; }
        };
        ajustarAltura();
        setTimeout(ajustarAltura, 150);
        setTimeout(ajustarAltura, 400);
    };

    document.getElementById('crudModal').classList.add('show');
}

function closeModal() {
    document.getElementById('crudModal').classList.remove('show');
    document.getElementById('crudModalFrame').src = '';
}

// ── Avatar dropdown ────────────────────────────────
document.getElementById('avatarBtn')?.addEventListener('click', e => {
    e.stopPropagation();
    document.getElementById('avatarDropdown').classList.toggle('open');
});

document.addEventListener('click', e => {
    if (!document.getElementById('avatarWrapper')?.contains(e.target))
        document.getElementById('avatarDropdown')?.classList.remove('open');
});
