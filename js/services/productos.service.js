// Los 6 endpoints de productos. Todas las peticiones envían el token.

// Cuando el producto trae una imagen nueva, se envía como multipart/form-data:
// los mismos campos de siempre + el archivo en el campo "foto".
// La imagen viaja JUNTO con el producto al guardar (no se sube antes), así no se guarda nada en el
// servidor hasta que el usuario confirma.
function cuerpoConFoto(producto, archivo) {
    const cuerpo = new FormData();

    Object.keys(producto).forEach(function (campo) {
        if (campo !== "foto") {
            cuerpo.append(campo, producto[campo]);
        }
    });

    cuerpo.append("foto", archivo);
    return cuerpo;
}

const ProductosService = {

    // GET /productos
    listar() {
        return Api.peticion("/productos", { protegida: true });
    },

    // GET /productos/:id
    obtener(id) {
        return Api.peticion("/productos/" + id, { protegida: true });
    },

    // POST /productos  (archivo = imagen nueva, opcional)
    crear(producto, archivo) {
        return Api.peticion("/productos", {
            metodo: "POST",
            cuerpo: archivo ? cuerpoConFoto(producto, archivo) : producto,
            protegida: true
        });
    },

    // PUT /productos/:id  (reemplaza todos los datos; archivo = imagen nueva, opcional)
    reemplazar(id, producto, archivo) {
        return Api.peticion("/productos/" + id, {
            metodo: "PUT",
            cuerpo: archivo ? cuerpoConFoto(producto, archivo) : producto,
            protegida: true
        });
    },

    // PATCH /productos/:id  (cambia solo algunos datos, por ejemplo { cantidad: 7 })
    actualizar(id, cambios) {
        return Api.peticion("/productos/" + id, { metodo: "PATCH", cuerpo: cambios, protegida: true });
    },

    // DELETE /productos/:id
    eliminar(id) {
        return Api.peticion("/productos/" + id, { metodo: "DELETE", protegida: true });
    }
};
