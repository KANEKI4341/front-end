// Función común que usan todos los servicios para hacer fetch a la API.

// Error que lanza la API: trae el código HTTP, el mensaje y los errores por campo.
class ApiError extends Error {
    constructor(estado, mensaje, errores) {
        super(mensaje);
        this.estado = estado;          // 400, 401, 404...
        this.errores = errores || {};  // { ref: "La referencia es obligatoria.", ... }
    }
}

const Api = {

    // ruta: "/productos"   opciones: { metodo, cuerpo, protegida }
    // protegida = true  ->  envía el token en el encabezado Authorization
    async peticion(ruta, opciones) {
        const config = opciones || {};
        const encabezados = {};
        const esFormulario =
            typeof FormData !== "undefined" && config.cuerpo instanceof FormData;

        if (config.cuerpo !== undefined && !esFormulario) {
            encabezados["Content-Type"] = "application/json";
        }

        if (config.protegida) {
            const token = Sesion.obtenerToken();
            if (token) {
                encabezados["Authorization"] = "Bearer " + token;
            }
        }

        let respuesta;
        try {
            respuesta = await fetch(API_URL + ruta, {
                method: config.metodo || "GET",
                headers: encabezados,
                body:
                    config.cuerpo === undefined
                        ? undefined
                        : esFormulario
                          ? config.cuerpo
                          : JSON.stringify(config.cuerpo)
            });
        } catch (error) {
            throw new ApiError(0, "No se pudo conectar con el servidor. ¿Está encendida la API?", {});
        }

        // 204 = eliminado, no viene cuerpo
        if (respuesta.status === 204) {
            return null;
        }

        let datos = null;
        try {
            datos = await respuesta.json();
        } catch (error) {
            datos = null;
        }

        if (!respuesta.ok) {
            // Token vencido o inválido: se cierra la sesión
            if (respuesta.status === 401 && config.protegida) {
                Sesion.cerrarSesion("vencida");
            }

            throw new ApiError(
                respuesta.status,
                (datos && datos.error) || "Ocurrió un error inesperado.",
                datos && datos.errores
            );
        }

        return datos;
    }
};
