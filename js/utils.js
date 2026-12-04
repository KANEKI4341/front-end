// Funciones pequeñas que usan todas las páginas

// Atajo para buscar un elemento por su id
function el(id) {
    return document.getElementById(id);
}

// 109900 -> "$ 109.900 COP"
function formatoPrecio(numero) {
    const signo = numero < 0 ? "−" : "";
    const texto = String(Math.abs(numero)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return signo + "$ " + texto + " COP";
}

// "$ 109.900 COP" -> 109900 (si está vacío devuelve NaN)
function leerPrecio(texto) {
    const negativo = texto.includes("-") || texto.includes("−");
    const digitos = texto.replace(/\D/g, "");
    if (digitos === "") {
        return NaN;
    }
    return negativo ? -Number(digitos) : Number(digitos);
}

// Evita que el texto escrito por el usuario rompa el HTML
function limpiar(texto) {
    const reemplazos = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return String(texto).replace(/[&<>"']/g, function (c) {
        return reemplazos[c];
    });
}

// ---------- Errores debajo de cada campo ----------
// Convención: la entrada tiene id "<prefijo><campo>" (p_ref) y su error "err_<prefijo><campo>" (err_p_ref)

// Escribe (o borra, si el mensaje está vacío) el error de un campo.
// Devuelve false si en la página no existe un lugar para ese error.
function ponerError(prefijo, campo, mensaje) {
    const error = el("err_" + prefijo + campo);
    if (!error) {
        return false;
    }

    error.textContent = mensaje;

    const entrada = el(prefijo + campo);
    const caja = entrada ? entrada.closest(".campo") : null;
    if (caja) {
        caja.classList.toggle("tiene_error", mensaje !== "");
    }

    return true;
}

// Borra los errores de todos los campos de un formulario
function limpiarErrores(prefijo, campos) {
    campos.forEach(function (campo) {
        ponerError(prefijo, campo, "");
    });
}

// Recorre el objeto "errores" que manda la API ({ ref: "...", talla: "..." }) y
// pone cada mensaje debajo de su campo. Devuelve los mensajes que no tienen campo
// (por ejemplo "general") para mostrarlos en otro lugar.
function mostrarErroresApi(prefijo, errores) {
    const sinCampo = [];

    Object.keys(errores).forEach(function (campo) {
        if (!ponerError(prefijo, campo, errores[campo])) {
            sinCampo.push(errores[campo]);
        }
    });

    return sinCampo;
}
