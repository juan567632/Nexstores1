// --- CONFIGURACIÓN PRINCIPAL ---
// Sustituye con tu número internacional exacto
const WHATSAPP_NUMBER = "TÚ_NUMERO_AQUÍ"; 

// --- BASES DE DATOS (CON LOCALSTORAGE) ---
let productos = JSON.parse(localStorage.getItem('nexstore_productos')) || [
    {
        id: 1,
        nombre: "Netflix Premium",
        descripcion: "4 Pantallas + 4K HDR",
        precio: 44900,
        imagen: "https://via.placeholder.com/300x150/1e1e1e/9b59b6?text=Netflix+Premium"
    },
    {
        id: 2,
        nombre: "Max Estándar",
        descripcion: "2 Pantallas + Full HD",
        precio: 24900,
        imagen: "https://via.placeholder.com/300x150/1e1e1e/9b59b6?text=Max+Estandar"
    }
];

let clientes = JSON.parse(localStorage.getItem('nexstore_clientes')) || [];
let ventas = JSON.parse(localStorage.getItem('nexstore_ventas')) || [];
let carrito = [];
let total = 0;
let graficaVentas = null;

function guardarEnMemoria() {
    localStorage.setItem('nexstore_productos', JSON.stringify(productos));
    localStorage.setItem('nexstore_clientes', JSON.stringify(clientes));
    localStorage.setItem('nexstore_ventas', JSON.stringify(ventas));
}

// --- RENDERIZADO DEL CATÁLOGO ---
function renderizarCatalogo() {
    const grid = document.getElementById('catalog-grid');
    grid.innerHTML = ''; 
    
    productos.forEach(producto => {
        const card = document.createElement('article');
        card.className = 'product-card';
        card.innerHTML = `
            <img src="${producto.imagen}" class="product-thumb" alt="${producto.nombre}">
            <h3>${producto.nombre}</h3>
            <p>${producto.descripcion}</p>
            <p class="price">$${producto.precio.toLocaleString('es-CO')}</p>
            <button class="btn-flotante btn-agregar" data-id="${producto.id}">Agregar al carrito</button>
            <button class="btn-flotante btn-eliminar" data-id="${producto.id}">Eliminar</button>
        `;
        grid.appendChild(card);
    });

    asignarEventosCarrito();
    asignarEventosEliminarProducto();
}

// --- LÓGICA DEL CARRITO (CON ELIMINACIÓN DE ÍTEMS) ---
function asignarEventosCarrito() {
    document.querySelectorAll('.btn-agregar').forEach(boton => {
        boton.onclick = (e) => {
            const prodId = parseInt(e.target.dataset.id);
            const producto = productos.find(p => p.id === prodId);
            
            if (producto) {
                carrito.push(producto);
                total += producto.precio;
                actualizarInterfazCarrito();
            }
        };
    });
}

function actualizarInterfazCarrito() {
    document.getElementById('cart-count').innerText = carrito.length;
    
    const contenedorItems = document.getElementById('cart-items');
    contenedorItems.innerHTML = ''; 
    
    carrito.forEach((item, index) => {
        const li = document.createElement('li');
        li.innerHTML = `
            <span>${item.nombre}</span> 
            <div class="cart-item-right">
                <span>$${item.precio.toLocaleString('es-CO')}</span>
                <button class="btn-quitar-item" data-index="${index}" title="Quitar del carrito">✖</button>
            </div>
        `;
        contenedorItems.appendChild(li);
    });
    
    document.getElementById('cart-total').innerText = `$${total.toLocaleString('es-CO')}`;

    // Asignar función a las "✖" para quitar del carrito
    document.querySelectorAll('.btn-quitar-item').forEach(boton => {
        boton.onclick = (e) => {
            const indice = parseInt(e.target.dataset.index);
            total -= carrito[indice].precio; // Restar precio
            carrito.splice(indice, 1); // Quitar del arreglo
            actualizarInterfazCarrito(); // Refrescar vista
        };
    });
}

// --- LÓGICA PARA ELIMINAR PRODUCTOS DEL CATÁLOGO ---
function asignarEventosEliminarProducto() {
    document.querySelectorAll('.btn-eliminar').forEach(boton => {
        boton.onclick = (e) => {
            const confirmar = confirm("¿Estás seguro de que deseas eliminar este producto?");
            if (confirmar) {
                const prodId = parseInt(e.target.dataset.id);
                productos = productos.filter(producto => producto.id !== prodId);
                guardarEnMemoria();
                renderizarCatalogo();
            }
        };
    });
}

// --- LÓGICA DE GRÁFICA DE VENTAS ---
function registrarVenta(monto) {
    const fecha = new Date().toLocaleDateString();
    const index = ventas.findIndex(v => v.fecha === fecha);
    
    if (index !== -1) {
        ventas[index].total += monto;
    } else {
        ventas.push({ fecha: fecha, total: monto });
    }
    
    guardarEnMemoria();
    if (graficaVentas) actualizarGrafica(); 
}

function actualizarGrafica() {
    const ctx = document.getElementById('salesChart').getContext('2d');
    const fechas = ventas.map(v => v.fecha);
    const totales = ventas.map(v => v.total);

    if (graficaVentas) {
        graficaVentas.destroy();
    }

    Chart.defaults.color = '#e0e0e0';
    Chart.defaults.borderColor = '#333';

    graficaVentas = new Chart(ctx, {
        type: 'line',
        data: {
            labels: fechas.length > 0 ? fechas : ['Sin datos'],
            datasets: [{
                label: 'Ingresos COP',
                data: totales.length > 0 ? totales : [0],
                borderColor: '#9b59b6', 
                backgroundColor: 'rgba(155, 89, 182, 0.2)',
                borderWidth: 3,
                fill: true,
                tension: 0.3 
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: true }
            }
        }
    });
}

document.getElementById('btn-clear-sales').onclick = () => {
    if(confirm("¿Estás seguro de querer borrar todo el historial de ventas?")) {
        ventas = [];
        guardarEnMemoria();
        actualizarGrafica();
    }
};

// --- CHECKOUT WHATSAPP Y REGISTRO DE VENTA ---
document.getElementById('checkout-whatsapp').addEventListener('click', () => {
    if (carrito.length === 0) {
        alert("El carrito está vacío.");
        return;
    }
    
    registrarVenta(total); // Guarda la venta en la gráfica

    let mensaje = "Hola, quiero adquirir los siguientes servicios:%0A%0A";
    carrito.forEach(item => {
        mensaje += `▪️ ${item.nombre} - $${item.precio.toLocaleString('es-CO')}%0A`;
    });
    mensaje += `%0A*Total del pedido: $${total.toLocaleString('es-CO')} COP*`;
    
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${mensaje}`;
    
    // Limpiar carrito después de confirmar la compra
    carrito = [];
    total = 0;
    actualizarInterfazCarrito();
    
    window.open(url, '_blank');
});

// --- PANEL ADMIN: SUBIR PRODUCTOS LOCALES CON PERSISTENCIA ---
document.getElementById('form-add-product').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const nombre = document.getElementById('prod-name').value;
    const precio = parseInt(document.getElementById('prod-price').value);
    const descripcion = document.getElementById('prod-desc').value;
    const inputImagen = document.getElementById('prod-image');
    const archivoImagen = inputImagen.files[0];
    
    if (archivoImagen) {
        const lector = new FileReader();
        lector.onload = function(evento) {
            const imagenBase64 = evento.target.result;
            const nuevoProducto = {
                id: Date.now(),
                nombre: nombre,
                descripcion: descripcion,
                precio: precio,
                imagen: imagenBase64
            };
            productos.push(nuevoProducto);
            guardarEnMemoria(); 
            renderizarCatalogo();
        };
        lector.readAsDataURL(archivoImagen);
    } else {
        const nuevoProducto = {
            id: Date.now(),
            nombre: nombre,
            descripcion: descripcion,
            precio: precio,
            imagen: "https://via.placeholder.com/300x150/1e1e1e/9b59b6?text=Sin+Imagen"
        };
        productos.push(nuevoProducto);
        guardarEnMemoria();
        renderizarCatalogo();
    }
    this.reset();
});

// --- PANEL ADMIN: GESTIÓN DE CLIENTES ---
function renderizarClientes() {
    const contenedorClientes = document.getElementById('client-list');
    contenedorClientes.innerHTML = ''; 
    
    if(clientes.length === 0) {
        contenedorClientes.innerHTML = '<p style="color: #aaa;">No hay clientes registrados aún.</p>';
        return;
    }

    clientes.forEach(cliente => {
        const li = document.createElement('li');
        li.innerHTML = `
            <div class="client-info">
                <h4>${cliente.nombre}</h4>
                <p><strong>Usuario:</strong> ${cliente.usuario} | <strong>Clave:</strong> ${cliente.clave}</p>
            </div>
            <button class="btn-eliminar-cliente" data-id="${cliente.id}">Eliminar</button>
        `;
        contenedorClientes.appendChild(li);
    });

    asignarEventosEliminarCliente();
}

document.getElementById('form-add-client').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const nombre = document.getElementById('client-name').value;
    const usuario = document.getElementById('client-user').value;
    const clave = document.getElementById('client-pass').value;
    
    const nuevoCliente = {
        id: Date.now(),
        nombre: nombre,
        usuario: usuario,
        clave: clave
    };

    clientes.push(nuevoCliente);
    guardarEnMemoria();
    renderizarClientes();
    
    this.reset(); 
    alert("¡Cuenta de cliente creada exitosamente!");
});

function asignarEventosEliminarCliente() {
    document.querySelectorAll('.btn-eliminar-cliente').forEach(boton => {
        boton.onclick = (e) => {
            const confirmar = confirm("¿Estás seguro de que deseas eliminar esta cuenta de cliente?");
            if (confirmar) {
                const clientId = parseInt(e.target.dataset.id);
                clientes = clientes.filter(cliente => cliente.id !== clientId);
                guardarEnMemoria();
                renderizarClientes(); 
            }
        };
    });
}

// --- CONTROL DE LOGIN Y SESIÓN (ADMIN vs CLIENTES) ---
const modalLogin = document.getElementById('login-modal');
const btnAbrir = document.getElementById('btn-mostrar-login');
const btnCerrarSesion = document.getElementById('btn-cerrar-sesion');
const btnCerrar = document.getElementById('btn-cerrar-login');
const formLogin = document.getElementById('login-form');

const panelAdmin = document.getElementById('admin-panel');
const moduleDashboard = document.getElementById('module-dashboard');
const moduleInventory = document.getElementById('module-inventory');
const moduleClients = document.getElementById('module-clients');

btnAbrir.onclick = () => modalLogin.style.display = 'flex';
btnCerrar.onclick = () => modalLogin.style.display = 'none';

window.onclick = (e) => {
    if (e.target === modalLogin) modalLogin.style.display = 'none';
};

formLogin.onsubmit = (e) => {
    e.preventDefault();
    
    const usuarioForm = document.getElementById('username').value;
    const claveForm = document.getElementById('password').value;
    
    if (usuarioForm === 'admin' && claveForm === '12345') {
        iniciarSesionComo(true); 
        return;
    }
    
    const clienteEncontrado = clientes.find(c => c.usuario === usuarioForm && c.clave === claveForm);
    
    if (clienteEncontrado) {
        iniciarSesionComo(false); 
    } else {
        alert("Usuario o contraseña incorrectos.");
    }
};

function iniciarSesionComo(esAdmin) {
    modalLogin.style.display = 'none';
    panelAdmin.style.display = 'block';
    
    if (esAdmin) {
        moduleDashboard.style.display = 'block';
        moduleInventory.style.display = 'block';
        moduleClients.style.display = 'block';
        actualizarGrafica(); 
    } else {
        moduleDashboard.style.display = 'none';
        moduleInventory.style.display = 'block';
        moduleClients.style.display = 'none';
    }
    
    btnAbrir.style.display = 'none';
    btnCerrarSesion.style.display = 'block';
    formLogin.reset();
}

btnCerrarSesion.onclick = () => {
    panelAdmin.style.display = 'none';
    moduleDashboard.style.display = 'none';
    moduleInventory.style.display = 'none';
    moduleClients.style.display = 'none';
    
    btnCerrarSesion.style.display = 'none';
    btnAbrir.style.display = 'block';
    
    alert("Sesión cerrada correctamente.");
};

// --- INICIALIZACIÓN ---
window.onload = () => {
    renderizarCatalogo();
    renderizarClientes();
};