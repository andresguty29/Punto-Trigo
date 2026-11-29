// Pagina en el navegador las tablas marcadas con el atributo data-paginar
(function () {
    const FILAS_POR_PAGINA = 10;

    document.querySelectorAll('table[data-paginar]').forEach(tabla => {
        const cuerpo = tabla.tBodies[0];
        if (!cuerpo || cuerpo.rows.length <= FILAS_POR_PAGINA) return;

        const controles = document.createElement('div');
        controles.className = 'pagination';
        controles.innerHTML = `
            <button type="button">Anterior</button>
            <span></span>
            <button type="button">Siguiente</button>
        `;
        tabla.after(controles);

        const [anterior, siguiente] = controles.querySelectorAll('button');
        const texto = controles.querySelector('span');
        let pagina = 1;

        function mostrar() {
            const filas = Array.from(cuerpo.rows);
            const totalPaginas = Math.ceil(filas.length / FILAS_POR_PAGINA);
            const inicio = (pagina - 1) * FILAS_POR_PAGINA;

            filas.forEach((fila, i) => {
                fila.hidden = i < inicio || i >= inicio + FILAS_POR_PAGINA;
            });

            texto.textContent = `Página ${pagina} de ${totalPaginas}`;
            anterior.disabled = pagina === 1;
            siguiente.disabled = pagina === totalPaginas;
        }

        anterior.addEventListener('click', () => { pagina--; mostrar(); });
        siguiente.addEventListener('click', () => { pagina++; mostrar(); });

        // Al ordenar por una columna se vuelve a la primera pagina. El evento llega
        // al encabezado despues de que la columna ya reordeno las filas.
        tabla.tHead?.addEventListener('click', () => { pagina = 1; mostrar(); });

        mostrar();
    });
})();
