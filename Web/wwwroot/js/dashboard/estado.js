let currentRows = [];
let filteredRows = [];
let selectedStatus = 'activo';
let currentPage = 1;
const pageSize = 10;

const dashboardData = JSON.parse(
    document.getElementById("dashboard-data").textContent
);
const modules = dashboardData.modules;
const currentRole = dashboardData.role;
const currentIdTrabajador = dashboardData.idTrabajador;
const apiBaseUrl = dashboardData.apiBaseUrl;

const state = {
    selected: modules[0]?.key ?? null,
    module: null
};

const crudRoutes = {
    usuarios: '/Usuario',
    planilla: '/Trabajador',
    puestos: '/Puesto',
    proveedores: '/Proveedor',
    productos: '/Producto',
    inventario: '/Inventario',
    produccion: '/Produccion',
    clientes: '/Cliente'
};

const els = {
    sidebar:       document.getElementById('sidebar'),
    title:         document.getElementById('moduleTitle'),
    tag:           document.getElementById('moduleTag'),
    description:   document.getElementById('moduleDescription'),
    tableTitle:    document.getElementById('tableTitle'),
    tableStatus:   document.getElementById('tableStatus'),
    tableWrap:     document.getElementById('tableWrap'),
    createButton:  document.getElementById('createButton')
};

const sidebarUi = {
    shell: document.querySelector('.page-shell'),
    toggle: document.getElementById('sidebarToggle'),
    backdrop: document.getElementById('sidebarBackdrop')
};

const SIDEBAR_HIDDEN_KEY = 'pt.sidebar.hidden';
let sidebarHidden = localStorage.getItem(SIDEBAR_HIDDEN_KEY) === '1';

function persistSidebarState() {
    localStorage.setItem(SIDEBAR_HIDDEN_KEY, sidebarHidden ? '1' : '0');
}

function applySidebarState() {
    sidebarUi.shell?.classList.toggle('sidebar-hidden', sidebarHidden);

    if (sidebarUi.toggle) {
        sidebarUi.toggle.setAttribute('aria-pressed', String(!sidebarHidden));
        sidebarUi.toggle.title = sidebarHidden ? 'Mostrar menu' : 'Ocultar menu';
    }
}
