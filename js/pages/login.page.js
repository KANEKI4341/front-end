// Página index.html: iniciar sesión y registrarse

const CAMPOS_AUTH = ["email", "password"];

Sesion.saltarSiHaySesion();

// ---------- Mensaje de arriba ----------
function mostrarAvisoAuth(texto, tipo) {
    const aviso = el("auth_aviso");
    aviso.textContent = texto;
    aviso.className = "aviso" + (tipo === "error" ? " is-error" : "");
    aviso.hidden = false;
}

function ocultarAvisoAuth() {
    el("auth_aviso").hidden = true;
}

// ---------- Pestañas ----------
function mostrarPestana(nombre) {
    const esLogin = nombre === "login";

    el("form_login").hidden = !esLogin;
    el("form_registro").hidden = esLogin;
    el("auth_switch_login").hidden = !esLogin;
    el("auth_switch_registro").hidden = esLogin;
    el("auth_access_note").hidden = !esLogin;
    el("auth_titulo").textContent = esLogin ? "Un buen día empieza aquí." : "Crea tu cuenta en Paso.";
    el("auth_subtitulo").textContent = esLogin
        ? "Ingresa a Paso y sigue haciendo crecer tu tienda."
        : "Regístrate para empezar a organizar tu inventario.";

    limpiarErrores("login_", CAMPOS_AUTH);
    limpiarErrores("reg_", CAMPOS_AUTH);
    ocultarAvisoAuth();
}

el("tab_login").addEventListener("click", function () {
    mostrarPestana("login");
});

el("tab_registro").addEventListener("click", function () {
    mostrarPestana("registro");
});

// Si el token venció, la API nos manda aquí con ?sesion=vencida
if (new URLSearchParams(window.location.search).get("sesion") === "vencida") {
    mostrarAvisoAuth("Tu sesión venció. Inicia sesión de nuevo.", "error");
}

// Muestra los errores que mandó la API debajo de cada campo
function manejarErrorFormulario(error, prefijo) {
    limpiarErrores(prefijo, CAMPOS_AUTH);

    if (error.estado === 400 && error.errores) {
        const sinCampo = mostrarErroresApi(prefijo, error.errores);
        if (sinCampo.length > 0) {
            mostrarAvisoAuth(sinCampo[0], "error");
        }
        return;
    }

    // 401 (credenciales incorrectas), sin conexión, etc.
    mostrarAvisoAuth(error.message, "error");
}

// ---------- Iniciar sesión ----------
el("form_login").addEventListener("submit", async function (e) {
    e.preventDefault();
    limpiarErrores("login_", CAMPOS_AUTH);
    ocultarAvisoAuth();
    el("btn_login").disabled = true;

    try {
        const respuesta = await AuthService.iniciarSesion({
            email: el("login_email").value,
            password: el("login_password").value
        });

        Sesion.guardarToken(respuesta.token);
        window.location.href = "app.html";
    } catch (error) {
        manejarErrorFormulario(error, "login_");
        el("btn_login").disabled = false;
    }
});

// ---------- Registro ----------
el("form_registro").addEventListener("submit", async function (e) {
    e.preventDefault();
    limpiarErrores("reg_", CAMPOS_AUTH);
    ocultarAvisoAuth();
    el("btn_registro").disabled = true;

    const email = el("reg_email").value;

    try {
        await AuthService.registrar({
            email: email,
            password: el("reg_password").value
        });

        // Cuenta creada: pasamos a la pestaña de login con el correo ya escrito
        el("form_registro").reset();
        mostrarPestana("login");
        el("login_email").value = email.trim();
        el("login_password").focus();
        mostrarAvisoAuth("Cuenta creada. Ya puedes iniciar sesión.", "ok");
    } catch (error) {
        manejarErrorFormulario(error, "reg_");
    }

    el("btn_registro").disabled = false;
});
