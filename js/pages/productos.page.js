// Página app.html: listado, filtros, formulario (crear y editar), eliminar y ajuste de existencias.
// Esta página NO hace fetch directo: todo pasa por ProductosService.

const CAMPOS = ["ref", "nombre", "descripcion", "categoria", "marca", "talla", "color", "cantidad", "compra", "venta", "foto"];
const PREFIJO = "p_";    // los campos del formulario son p_ref, p_nombre...
const POR_PAGINA = 6;
const STOCK_BAJO = 5;    // 5 pares o menos = stock bajo
const MAX_FOTO_BYTES = 5 * 1024 * 1024;
const TIPOS_FOTO = ["image/jpeg", "image/png", "image/webp", "image/gif"];

let productos = [];          // lista que llegó de la API
let pagina = 1;
let idEditando = null;       // null = estamos creando
let idParaEliminar = null;
let temporizadorAviso = null;
let archivoFoto = null;      // imagen elegida que todavía NO se ha guardado (se envía al guardar el producto)
let vistaTemporal = null;    // dirección temporal (blob:) para mostrar esa imagen antes de guardar

Sesion.exigirSesion();

// ==================== MENSAJES ====================
function mostrarAviso(texto, tipo) {
    const aviso = el("aviso");
    aviso.textContent = texto;
    aviso.className = "aviso" + (tipo === "error" ? " is-error" : "");
    aviso.hidden = false;

    clearTimeout(temporizadorAviso);
    if (tipo !== "error") {
        temporizadorAviso = setTimeout(function () {
            aviso.hidden = true;
        }, 4000);
    }
}

function ocultarAviso() {
    clearTimeout(temporizadorAviso);
    el("aviso").hidden = true;
}

// ==================== USUARIO (barra de arriba) ====================
function mostrarUsuario() {
    const datos = Sesion.leerDatos();
    if (!datos) {
        return;
    }

    el("usuario_email").textContent = datos.email;
    el("usuario_rol").textContent = datos.rol === "admin" ? "Administrador" : "Usuario";
    el("usuario_avatar").textContent = datos.email.slice(0, 2).toUpperCase();
}

// ==================== LISTADO ====================
async function cargarProductos() {
    try {
        productos = await ProductosService.listar();     // GET /productos
        actualizarListado();
    } catch (error) {
        el("contador").textContent = "No se pudieron cargar los productos";
        mostrarAviso(error.message, "error");
    }
}

function esStockBajo(producto) {
    return producto.cantidad <= STOCK_BAJO;
}

// Las fotos las sirve la API: "/uploads/productos/x.jpg" y "assets/img/x.jpg" salen de http://localhost:3000
function rutaFoto(foto) {
    const ruta = String(foto || "").trim();

    if (ruta === "" || /^(https?:|blob:|data:)/i.test(ruta)) {
        return ruta;
    }

    return API_URL + (ruta.startsWith("/") ? "" : "/") + ruta;
}

function filtrarProductos() {
    const texto = el("buscar").value.trim().toLowerCase();
    const categoria = el("f-categoria").value;
    const marca = el("f-marca").value;
    const existencias = el("f-existencias").value;

    return productos.filter(function (p) {
        const coincideTexto =
            p.nombre.toLowerCase().includes(texto) ||
            p.ref.toLowerCase().includes(texto) ||
            p.marca.toLowerCase().includes(texto);

        const coincideCategoria = categoria === "" || p.categoria === categoria;
        const coincideMarca = marca === "" || p.marca === marca;

        let coincideExistencias = true;
        if (existencias === "bajo") {
            coincideExistencias = esStockBajo(p);
        } else if (existencias === "disponible") {
            coincideExistencias = !esStockBajo(p);
        }

        return coincideTexto && coincideCategoria && coincideMarca && coincideExistencias;
    });
}

function mostrarResumen() {
    let pares = 0;
    let bajos = 0;

    productos.forEach(function (p) {
        pares += p.cantidad;
        if (esStockBajo(p)) {
            bajos++;
        }
    });

    el("stat_productos").textContent = productos.length;
    el("stat_pares").textContent = pares;
    el("stat_bajo").textContent = bajos + (bajos === 1 ? " producto" : " productos");
}

function crearTarjeta(p) {
    const bajo = esStockBajo(p);
    const pares = p.cantidad === 1 ? "1 par" : p.cantidad + " pares";
    const textoStock = bajo ? pares + " · Stock bajo" : pares;

    return `
        <article class="tarjeta_producto">
            <div class="tarjeta_producto_imagen">
                <span class="tarjeta_producto_ref">${limpiar(p.ref)}</span>
                ${p.foto ? '<img src="' + limpiar(rutaFoto(p.foto)) + '" alt="' + limpiar(p.nombre) + '" loading="lazy" onerror="this.style.display=\'none\'">' : ""}
            </div>

            <div class="tarjeta_producto_body">
                <h2 class="tarjeta_producto_titulo">${limpiar(p.nombre)}</h2>
                <p class="tarjeta_producto_desc">${limpiar(p.marca)} · Talla ${p.talla} · ${limpiar(p.color)}</p>

                <dl class="prices">
                    <div>
                        <dt>Compra</dt>
                        <dd class="price-buy">${formatoPrecio(p.compra)}</dd>
                    </div>
                    <div>
                        <dt>Venta</dt>
                        <dd class="price-sell">${formatoPrecio(p.venta)}</dd>
                    </div>
                </dl>

                <div class="stock">
                    <span>Existencias</span>
                    <div class="stock_control">
                        <button type="button" class="stock_btn" data-menos="${p.id}" aria-label="Quitar un par" ${p.cantidad === 0 ? "disabled" : ""}>−</button>
                        <strong class="stock_value ${bajo ? "is-bajo" : ""}">${textoStock}</strong>
                        <button type="button" class="stock_btn" data-mas="${p.id}" aria-label="Agregar un par">+</button>
                    </div>
                </div>

                <div class="card__actions">
                    <button type="button" class="btn btn_secundario" data-editar="${p.id}">Editar</button>
                    <button type="button" class="btn btn_peligro" data-eliminar="${p.id}">Eliminar</button>
                </div>
            </div>
        </article>
    `;
}

// Vuelve a calcular y dibujar todo el listado
function actualizarListado() {
    const lista = filtrarProductos();
    const totalPaginas = Math.max(1, Math.ceil(lista.length / POR_PAGINA));

    if (pagina > totalPaginas) {
        pagina = totalPaginas;
    }

    const inicio = (pagina - 1) * POR_PAGINA;
    const visibles = lista.slice(inicio, inicio + POR_PAGINA);

    mostrarResumen();

    el("listado").innerHTML = visibles.map(crearTarjeta).join("");
    el("vacio").hidden = lista.length > 0;
    el("contador").textContent = "Mostrando " + lista.length + (lista.length === 1 ? " producto" : " productos");

    if (lista.length === 0) {
        el("paginacion").textContent = "0 productos";
    } else {
        el("paginacion").textContent =
            (inicio + 1) + "–" + (inicio + visibles.length) + " de " + lista.length +
            " productos · Página " + pagina + " de " + totalPaginas;
    }

    el("btn_anterior").disabled = pagina === 1;
    el("btn_siguiente").disabled = pagina === totalPaginas;
}

// PATCH /productos/:id  ->  cambia solo la cantidad
async function cambiarStock(id, cambio) {
    const producto = productos.find(function (p) {
        return p.id === id;
    });

    if (!producto || producto.cantidad + cambio < 0) {
        return;
    }

    try {
        const actualizado = await ProductosService.actualizar(id, { cantidad: producto.cantidad + cambio });

        productos = productos.map(function (p) {
            return p.id === id ? actualizado : p;
        });
        actualizarListado();
    } catch (error) {
        mostrarAviso(error.message, "error");
    }
}

// ==================== FORMULARIO ====================
function mostrarVista(nombre) {
    el("vista_listado").hidden = nombre !== "listado";
    el("vista_formulario").hidden = nombre !== "formulario";
    window.scrollTo(0, 0);
}

function mostrarEstado(texto, tipo) {
    el("estado").textContent = texto;
    el("estado").className = tipo;   // "is-ok", "is-error" o ""
}

function escribirCampo(campo, valor) {
    el(PREFIJO + campo).value = valor;
}

// Número escrito en un campo, o "" si está vacío (la API se encarga de decir que falta)
function numeroOVacio(texto) {
    return texto.trim() === "" ? "" : Number(texto);
}

function precioOVacio(texto) {
    const precio = leerPrecio(texto);
    return isNaN(precio) ? "" : precio;
}

// Lo que se manda a la API: SIN validar aquí, la API responde con un error por campo
function leerFormulario() {
    return {
        ref: el("p_ref").value,
        nombre: el("p_nombre").value,
        descripcion: el("p_descripcion").value,
        categoria: el("p_categoria").value,
        marca: el("p_marca").value,
        talla: numeroOVacio(el("p_talla").value),
        color: el("p_color").value,
        cantidad: numeroOVacio(el("p_cantidad").value),
        compra: precioOVacio(el("p_compra").value),
        venta: precioOVacio(el("p_venta").value),
        foto: el("p_foto").value
    };
}

function mostrarFoto(ruta, nombre) {
    const imagen = String(ruta || "").trim();
    const tieneFoto = imagen !== "";

    el("foto_vacia").hidden = tieneFoto;
    el("foto_cargada").hidden = !tieneFoto;
    el("preview").hidden = false;   // si una imagen anterior falló, el recuadro vuelve a mostrarse

    if (!tieneFoto) {
        el("preview_img").removeAttribute("src");
        el("foto_nombre").textContent = "";
        return;
    }

    el("preview_img").src = rutaFoto(imagen);
    el("foto_nombre").textContent = nombre || imagen.split("/").pop();
}

// Muestra la imagen elegida (aún sin guardar) o, si no hay, la que ya tiene el producto
function actualizarVistaPrevia() {
    if (archivoFoto) {
        mostrarFoto(vistaTemporal, archivoFoto.name + " · Se guardará con el producto");
    } else {
        mostrarFoto(el("p_foto").value);
    }
}

// Olvida la imagen elegida que no se guardó
function descartarFotoElegida() {
    if (vistaTemporal) {
        URL.revokeObjectURL(vistaTemporal);
    }

    vistaTemporal = null;
    archivoFoto = null;
    el("archivo_foto").value = "";
}

// El usuario eligió una imagen: solo se revisa y se muestra. NO se sube todavía.
// (Subirla al elegirla guardaba un archivo nuevo en el proyecto y Live Server recargaba la página,
// por eso el formulario se cerraba.) La imagen viaja junto con el producto al pulsar Guardar.
function elegirFoto() {
    const archivo = el("archivo_foto").files[0];

    if (!archivo) {
        return;
    }

    if (!TIPOS_FOTO.includes(archivo.type)) {
        el("archivo_foto").value = "";
        ponerError(PREFIJO, "foto", "Elige una imagen JPG, PNG, WebP o GIF.");
        return;
    }

    if (archivo.size > MAX_FOTO_BYTES) {
        el("archivo_foto").value = "";
        ponerError(PREFIJO, "foto", "La imagen no puede superar los 5 MB.");
        return;
    }

    if (archivo.size === 0) {
        el("archivo_foto").value = "";
        ponerError(PREFIJO, "foto", "El archivo de imagen está vacío.");
        return;
    }

    ponerError(PREFIJO, "foto", "");
    descartarFotoElegida();

    archivoFoto = archivo;
    vistaTemporal = URL.createObjectURL(archivo);
    actualizarVistaPrevia();
}

function limpiarFormulario() {
    descartarFotoElegida();

    CAMPOS.forEach(function (campo) {
        escribirCampo(campo, "");
    });

    limpiarErrores(PREFIJO, CAMPOS);
    mostrarEstado("Los cambios se guardarán al confirmar.", "");
    actualizarVistaPrevia();
}

// Cierra el formulario y vuelve al listado sin guardar
function volverAlListado() {
    descartarFotoElegida();
    mostrarVista("listado");
}

function abrirFormularioCrear() {
    idEditando = null;
    limpiarFormulario();

    el("form_titulo").textContent = "Crear producto";
    el("form_subtitulo").textContent = "Añade un nuevo par a tu inventario.";
    el("btn_guardar").textContent = "Crear producto";

    ocultarAviso();
    mostrarVista("formulario");
}

// GET /productos/:id  ->  trae el producto para llenar el formulario
async function abrirFormularioEditar(id) {
    try {
        const producto = await ProductosService.obtener(id);

        idEditando = producto.id;
        limpiarFormulario();

        CAMPOS.forEach(function (campo) {
            escribirCampo(campo, producto[campo]);
        });
        escribirCampo("compra", formatoPrecio(producto.compra));
        escribirCampo("venta", formatoPrecio(producto.venta));
        actualizarVistaPrevia();

        el("form_titulo").textContent = "Editar producto";
        el("form_subtitulo").textContent = "Actualiza los datos de tu producto.";
        el("btn_guardar").textContent = "Guardar cambios";

        ocultarAviso();
        mostrarVista("formulario");
    } catch (error) {
        mostrarAviso(error.message, "error");

        // Si ya no existe (404), se refresca la lista
        if (error.estado === 404) {
            cargarProductos();
        }
    }
}

function enfocarPrimerError(errores) {
    const primero = CAMPOS.find(function (campo) {
        return errores[campo];
    });

    if (!primero) {
        return;
    }

    const entrada = el(PREFIJO + primero);

    if (entrada) {
        entrada.focus();
    }
}

// Guardar: POST si es nuevo, PUT si se está editando
async function guardarProducto(e) {
    e.preventDefault();

    limpiarErrores(PREFIJO, CAMPOS);
    mostrarEstado("Guardando...", "");
    el("btn_guardar").disabled = true;

    const datos = leerFormulario();
    const creando = idEditando === null;

    try {
        if (creando) {
            await ProductosService.crear(datos, archivoFoto);                    // POST /productos
        } else {
            await ProductosService.reemplazar(idEditando, datos, archivoFoto);   // PUT /productos/:id
        }

        pagina = 1;
        volverAlListado();
        mostrarAviso(creando ? "Producto creado." : "Cambios guardados.", "ok");
        await cargarProductos();
    } catch (error) {
        const errores = error.errores || {};
        const cantidad = Object.keys(errores).length;

        if (error.estado === 400 && cantidad > 0) {
            // Cada mensaje va debajo de su campo
            const sinCampo = mostrarErroresApi(PREFIJO, errores);

            if (sinCampo.length > 0) {
                mostrarEstado(sinCampo[0], "is-error");
            } else {
                mostrarEstado(
                    "No se pudo guardar. Corrige " + cantidad + (cantidad === 1 ? " campo." : " campos."),
                    "is-error"
                );
            }

            enfocarPrimerError(errores);
        } else {
            mostrarEstado(error.message, "is-error");
        }
    }

    el("btn_guardar").disabled = false;
}

// ==================== ELIMINAR ====================
function abrirModal(producto) {
    idParaEliminar = producto.id;
    el("modal_titulo").textContent = "¿Eliminar " + producto.nombre + "?";
    el("modal_texto").textContent =
        "Se eliminarán el producto, su fotografía, sus precios y sus " + producto.cantidad + " pares del catálogo.";
    el("modal").hidden = false;
    el("modal_cancelar").focus();
}

function cerrarModal() {
    el("modal").hidden = true;
    idParaEliminar = null;
}

// DELETE /productos/:id  (solo admin: si no lo eres, la API responde 403)
async function confirmarEliminar() {
    const id = idParaEliminar;
    cerrarModal();

    try {
        await ProductosService.eliminar(id);

        productos = productos.filter(function (p) {
            return p.id !== id;
        });
        actualizarListado();
        mostrarAviso("Producto eliminado.", "ok");
    } catch (error) {
        mostrarAviso(error.message, "error");

        if (error.estado === 404) {
            cargarProductos();
        }
    }
}

// ==================== EVENTOS ====================

// Botones de cada tarjeta (editar, eliminar, + y -)
el("listado").addEventListener("click", function (e) {
    const editar = e.target.closest("[data-editar]");
    const eliminar = e.target.closest("[data-eliminar]");
    const mas = e.target.closest("[data-mas]");
    const menos = e.target.closest("[data-menos]");

    if (editar) {
        abrirFormularioEditar(Number(editar.dataset.editar));
    }

    if (eliminar) {
        const producto = productos.find(function (p) {
            return p.id === Number(eliminar.dataset.eliminar);
        });
        if (producto) {
            abrirModal(producto);
        }
    }

    if (mas) {
        cambiarStock(Number(mas.dataset.mas), 1);
    }

    if (menos) {
        cambiarStock(Number(menos.dataset.menos), -1);
    }
});

// Búsqueda y filtros
["buscar", "f-categoria", "f-marca", "f-existencias"].forEach(function (id) {
    el(id).addEventListener("input", function () {
        pagina = 1;
        actualizarListado();
    });
});

// Paginación
el("btn_anterior").addEventListener("click", function () {
    pagina--;
    actualizarListado();
});

el("btn_siguiente").addEventListener("click", function () {
    pagina++;
    actualizarListado();
});

// Formulario
el("btn_crear").addEventListener("click", abrirFormularioCrear);
el("form_producto").addEventListener("submit", guardarProducto);

el("btn_volver").addEventListener("click", volverAlListado);

el("btn_cancelar").addEventListener("click", volverAlListado);

el("btn_subir_foto").addEventListener("click", function () {
    el("archivo_foto").click();
});

el("btn_cambiar_foto").addEventListener("click", function () {
    el("archivo_foto").click();
});

el("btn_quitar_foto").addEventListener("click", function () {
    descartarFotoElegida();
    el("p_foto").value = "";
    ponerError(PREFIJO, "foto", "");
    actualizarVistaPrevia();
});

el("archivo_foto").addEventListener("change", elegirFoto);

// Cuando el usuario corrige un campo con error, se quita el mensaje de ese campo
CAMPOS.forEach(function (campo) {
    el(PREFIJO + campo).addEventListener("input", function () {
        ponerError(PREFIJO, campo, "");
    });
});

// Los precios se muestran con formato al salir del campo
["compra", "venta"].forEach(function (campo) {
    el(PREFIJO + campo).addEventListener("blur", function () {
        const precio = leerPrecio(el(PREFIJO + campo).value);
        if (!isNaN(precio)) {
            el(PREFIJO + campo).value = formatoPrecio(precio);
        }
    });
});

// Si la imagen no se puede cargar se avisa (y mostrarFoto vuelve a mostrar el recuadro con la siguiente)
el("preview_img").addEventListener("error", function () {
    el("preview").hidden = true;
    el("foto_nombre").textContent = "No se pudo cargar la imagen.";
});

// Ventana de confirmación
el("modal_cancelar").addEventListener("click", cerrarModal);
el("modal_eliminar").addEventListener("click", confirmarEliminar);

el("modal").addEventListener("click", function (e) {
    if (e.target === el("modal")) {
        cerrarModal();
    }
});

document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !el("modal").hidden) {
        cerrarModal();
    }
});

// Cerrar sesión
el("btn_salir").addEventListener("click", function () {
    Sesion.cerrarSesion();
});

// ==================== INICIO ====================
mostrarUsuario();
cargarProductos();
