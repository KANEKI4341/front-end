# Paso Zapatería · Front-end

Página hecha con **HTML, CSS y JavaScript** que consume la API de la zapatería con `fetch`.
Los datos vienen de la API (MySQL); `localStorage` solo guarda el **token**.

Este es el repositorio del **front-end**. La API está en el repositorio `zapateria-api`.

## Cómo ejecutarlo

1. **Enciende primero la API** (mira el README de `zapateria-api`). Debe estar en `http://localhost:3000`.
2. Abre esta carpeta en Visual Studio Code y ejecuta `index.html` con la extensión **Live Server** (normalmente queda en `http://127.0.0.1:5500`).
3. Regístrate (el **primer usuario** que se registra queda como administrador) e inicia sesión.

Si tu API usa otro puerto o dirección, cámbiala en `js/config.js`:

```js
const API_URL = "http://localhost:3000";
```

## Estructura

```
proyecto-front/
├── index.html              login y registro
├── app.html                el CRUD de productos
├── assets/img/             imágenes de los productos de ejemplo
├── css/
│   ├── styles.css          estilos generales (menú, tarjetas, botones, modal)
│   ├── stylesCreate.css    estilos del formulario
│   ├── auth.css            estilos del login y registro
│   └── app.css             detalles de app.html
└── js/
    ├── config.js           la URL de la API
    ├── sesion.js           guarda, lee y borra el token
    ├── utils.js            funciones pequeñas (precios, errores debajo de cada campo)
    ├── pages/              DOM y eventos de cada página
    │   ├── login.page.js       index.html
    │   └── productos.page.js   app.html
    └── services/           aquí van todos los fetch
        ├── api.js                  función común de fetch y manejo de errores
        ├── auth.service.js         registro y login
        └── productos.service.js    los 6 endpoints de productos
```

Al elegir una imagen en el formulario solo se **muestra la vista previa**: no se sube nada todavía. Al pulsar **Guardar**, la imagen se envía junto con los datos del producto (`multipart/form-data`) y la API la guarda en su propia carpeta `uploads/productos/`. Así no se crea ningún archivo dentro de este proyecto y Live Server no recarga la página mientras editas.

## Cómo funciona

1. **index.html** → `login.page.js` llama a `AuthService`. Si el login sale bien, `Sesion.guardarToken()` guarda el token y se pasa a `app.html`.
2. **app.html** → `Sesion.exigirSesion()` revisa que haya un token vigente; si no, vuelve al login.
3. `productos.page.js` nunca hace `fetch` directo: llama a `ProductosService`, que usa `Api.peticion()`, y esta envía el token en el encabezado `Authorization: Bearer <token>`.
4. Si la API responde **401** (token vencido o inválido), se borra el token y se vuelve al login.
5. Si la API responde **400** con errores por campo, `mostrarErroresApi()` pone cada mensaje debajo de su campo.

## Qué endpoint usa cada acción

| Acción en la página | Petición |
|---------------------|----------|
| Ver el listado | `GET /productos` |
| Abrir "Editar" (llena el formulario) | `GET /productos/:id` |
| Crear producto (con o sin imagen) | `POST /productos` |
| Guardar cambios (con o sin imagen nueva) | `PUT /productos/:id` |
| Botones **+** y **−** de existencias | `PATCH /productos/:id` |
| Eliminar (solo administrador) | `DELETE /productos/:id` |
| Registrarse / Iniciar sesión | `POST /auth/registro` · `POST /auth/login` |

## Errores por campo

El formulario **no valida por su cuenta**: manda lo que el usuario escribió y la API responde con un mensaje por cada campo con error, por ejemplo:

```json
{ "errores": { "ref": "La referencia es obligatoria.", "talla": "La talla debe estar entre 35 y 45." } }
```

Cada clave coincide con el `id` del campo (`p_ref`, `p_talla`...) y su mensaje se escribe en el `<p class="campo_error" id="err_p_ref">` que está debajo.
