// Guarda y borra el token. Es lo ÚNICO que se guarda en localStorage.

const CLAVE_TOKEN = "token";

const Sesion = {

    guardarToken(token) {
        localStorage.setItem(CLAVE_TOKEN, token);
    },

    obtenerToken() {
        return localStorage.getItem(CLAVE_TOKEN);
    },

    borrarToken() {
        localStorage.removeItem(CLAVE_TOKEN);
    },

    // Lee los datos que lleva dentro el token (id, email, rol, exp) solo para mostrarlos en pantalla.
    // La seguridad real la hace la API, no esta función.
    leerDatos() {
        const token = this.obtenerToken();
        if (!token) {
            return null;
        }

        try {
            const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
            const texto = decodeURIComponent(
                atob(base64)
                    .split("")
                    .map(function (c) {
                        return "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2);
                    })
                    .join("")
            );
            return JSON.parse(texto);
        } catch (error) {
            return null;
        }
    },

    // true si hay un token que todavía no ha vencido
    haySesion() {
        const datos = this.leerDatos();

        if (!datos || !datos.exp || datos.exp * 1000 <= Date.now()) {
            this.borrarToken();
            return false;
        }

        return true;
    },

    // Borra el token y vuelve a la página de login. motivo = "vencida" muestra un aviso en el login.
    cerrarSesion(motivo) {
        this.borrarToken();
        window.location.href = "index.html" + (motivo ? "?sesion=" + motivo : "");
    },

    // Se usa en app.html: si no hay sesión, manda al login
    exigirSesion() {
        if (!this.haySesion()) {
            window.location.href = "index.html";
        }
    },

    // Se usa en index.html: si ya hay sesión, manda directo al CRUD
    saltarSiHaySesion() {
        if (this.haySesion()) {
            window.location.href = "app.html";
        }
    }
};
