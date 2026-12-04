// Peticiones de registro e inicio de sesión

const AuthService = {

    // POST /auth/registro  ->  201
    registrar(datos) {
        return Api.peticion("/auth/registro", { metodo: "POST", cuerpo: datos });
    },

    // POST /auth/login  ->  200 { token, usuario }
    iniciarSesion(datos) {
        return Api.peticion("/auth/login", { metodo: "POST", cuerpo: datos });
    }
};
