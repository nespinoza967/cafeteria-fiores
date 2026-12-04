# Cafetería Fiores

Aplicación para que los estudiantes armen su pedido desde el celular, elijan una hora de retiro y lo pasen a buscar listo.

- **Back end:** API RESTful con Django 5.2, Django REST Framework y autenticación JWT (SimpleJWT).
- **Front end:** React 19 con Vite y React Router.
- **Base de datos:** SQLite en local y PostgreSQL en producción.

Evaluación N°4 · Programación Back End (TI3041).

## URLs publicadas

| Parte | URL |
|---|---|
| Front end (Netlify) | https://cafeteria-fiores.netlify.app |
| API (Render) | https://cafeteria-fiores-api.onrender.com/api/ |
| Django Admin | https://cafeteria-fiores-api.onrender.com/admin/ |

> La API está en el plan gratuito de Render: si estuvo inactiva, la primera petición puede tardar entre 30 y 50 segundos.

## Usuarios de prueba

Se cargan con los datos de prueba (`backend/fiorecore/fixtures/datos_prueba.json`); el barista, con `usuario_barista.json`.

| Usuario | Contraseña | Rol |
|---|---|---|
| `encargado` | `Encargado123!` | Encargado (también entra a Django Admin) |
| `barista` | `Barista123!` | Barista: ve y avanza los pedidos del día y ve el catálogo completo en modo lectura; no lo modifica ni entra a Django Admin |
| `cliente1` | `Cliente123!` | Cliente |
| `cliente2` | `Cliente123!` | Cliente |

Los datos de prueba incluyen 5 categorías y 22 productos. Té de hierbas y Wrap de pollo no tienen stock; Café helado y Kuchen de manzana no están disponibles.

## Ejecutar el proyecto en local

Requisitos: Python 3.13 o superior, Node.js 20 o superior y Git.

### 1. Back end

```bash
cd backend
python -m venv venv
venv\Scripts\activate          # Windows  (Linux/Mac: source venv/bin/activate)
pip install -r requirements.txt
copy .env.example .env         # Linux/Mac: cp .env.example .env  → luego completar SECRET_KEY
python manage.py migrate
python manage.py cargar_datos_iniciales   # datos de prueba (si la base está vacía) y usuario barista
python manage.py runserver
```

La API queda en `http://localhost:8000/api/`.

Para generar una `SECRET_KEY`:

```bash
python -c "import secrets; print(secrets.token_urlsafe(50))"
```

### 2. Front end

```bash
cd frontend
npm install
copy .env.example .env.local   # opcional: por defecto usa http://localhost:8000/api
npm run dev
```

La aplicación queda en `http://localhost:5173`.

## Variables de entorno

Los valores reales no se suben al repositorio: `.env` está en `.gitignore`.

### Back end (`backend/.env`)

| Variable | Descripción | Ejemplo |
|---|---|---|
| `SECRET_KEY` | Clave secreta de Django (obligatoria) | *(cadena aleatoria)* |
| `DEBUG` | Modo depuración; `False` en producción | `True` |
| `ALLOWED_HOSTS` | Hosts permitidos, separados por coma | `localhost,127.0.0.1` |
| `CORS_ALLOWED_ORIGINS` | Orígenes del front end que pueden usar la API | `http://localhost:5173` |
| `DATABASE_URL` | Base de datos; si no se define, usa SQLite | `postgres://usuario:clave@host:5432/base` |
| `CSRF_TRUSTED_ORIGINS` | *(opcional)* Orígenes de confianza para el admin | `https://mi-api.onrender.com` |
| `LIMITE_LOGIN` | *(opcional)* Intentos de login permitidos por IP; por defecto `10/min` | `10/min` |
| `LIMITE_REGISTRO` | *(opcional)* Cuentas que se pueden crear por IP; por defecto `5/min` | `5/min` |

En Render, el dominio público (`RENDER_EXTERNAL_HOSTNAME`) se agrega solo a `ALLOWED_HOSTS` y a `CSRF_TRUSTED_ORIGINS`.

### Front end (`frontend/.env.local` o el panel de Netlify)

| Variable | Descripción | Ejemplo |
|---|---|---|
| `VITE_API_URL` | URL base de la API, sin barra final | `http://localhost:8000/api` |

## Endpoints de la API

Todos los endpoints están bajo `/api/` y responden en JSON. Todos, salvo login y refresh, exigen la cabecera `Authorization: Bearer <token de acceso>`; sin un token válido responden **401**. Las listas vienen paginadas de a 10 elementos (`?page=2`).

### Autenticación

| Método | Endpoint | Descripción | Acceso |
|---|---|---|---|
| POST | `/api/auth/login/` | `{username, password}` → `{access, refresh}`. `username` puede ser el usuario o el correo. El token de acceso dura 30 minutos. Máximo 10 intentos por minuto (después responde **429**) | Público |
| POST | `/api/auth/registro/` | `{first_name, last_name, email, password, password2}` → 201 con `{usuario, access, refresh}`. Siempre crea un **cliente** y el correo pasa a ser el usuario. Contraseña: mínimo 8 caracteres, 1 mayúscula, 1 número y 1 carácter especial; se guarda cifrada (PBKDF2). Máximo 5 registros por minuto | Público |
| POST | `/api/auth/refresh/` | `{refresh}` → `{access}` nuevo | Público (requiere el token de refresco) |
| GET | `/api/me/` | Usuario conectado y su `rol` (`cliente`, `encargado` o `barista`) | Autenticado |

### Catálogo

| Método | Endpoint | Descripción | Acceso |
|---|---|---|---|
| GET | `/api/categorias/` | Lista de categorías (el cliente solo ve las activas; encargado y barista, todas) | Autenticado |
| POST | `/api/categorias/` | Crear categoría → 201 | Encargado (cliente y barista: 403) |
| GET | `/api/categorias/{id}/` | Detalle → 200 / 404 | Autenticado |
| PUT / PATCH | `/api/categorias/{id}/` | Editar → 200 / 400 | Encargado (cliente y barista: 403) |
| DELETE | `/api/categorias/{id}/` | Eliminar → 204; **409** si tiene productos | Encargado |
| GET | `/api/productos/` | Lista. Filtros: `?search=` (nombre o código), `?categoria=<id>`, `?disponible=true\|false` | Autenticado |
| POST | `/api/productos/` | Crear producto → 201 / 400 con errores por campo | Encargado (cliente y barista: 403) |
| GET | `/api/productos/{id}/` | Detalle → 200 / 404 | Autenticado |
| PUT / PATCH | `/api/productos/{id}/` | Editar → 200 / 400 | Encargado (cliente y barista: 403) |
| DELETE | `/api/productos/{id}/` | Eliminar → 204; **409** si figura en algún pedido | Encargado |

Validaciones de producto: código con formato `CAF-000`, precio de $100 a $20.000 y stock no negativo. El cliente solo ve productos disponibles de categorías activas; los que no tienen stock aparecen con `agotado: true`. El encargado y el barista ven el catálogo completo, pero el barista solo en modo lectura (403 al crear, editar o eliminar).

### Pedidos

| Método | Endpoint | Descripción | Acceso |
|---|---|---|---|
| GET | `/api/pedidos/` | Cliente: sus pedidos. Encargado y barista: los pedidos de hoy. Filtro `?estado=PENDIENTE` (encargado y barista pueden usar `?fecha=todas`) | Autenticado |
| POST | `/api/pedidos/` | Crear pedido (ver el cuerpo más abajo) → 201 / 400 | Cliente (encargado y barista: 403) |
| GET | `/api/pedidos/{id}/` | Detalle con productos, precios y total. El pedido de otro cliente responde **404** | Dueño, encargado o barista |
| POST | `/api/pedidos/{id}/cancelar/` | Cancela un pedido Pendiente y repone el stock | Dueño (cliente) |
| POST | `/api/pedidos/{id}/avanzar/` | Pendiente → En preparación → Listo → Entregado, sin saltar ni retroceder | Encargado o barista (cliente: 403) |

Cuerpo para crear un pedido:

```json
{
  "hora_retiro": "10:30",
  "observacion": "sin azúcar",
  "items": [{ "producto": 1, "cantidad": 2 }, { "producto": 3, "cantidad": 1 }]
}
```

Reglas al crear un pedido:
- Máximo 10 unidades en total.
- Hora de retiro entre 08:00 y 18:00, con al menos 20 minutos de anticipación.
- Confirmación **todo o nada**: si un producto no tiene stock suficiente, no se crea nada y la respuesta indica cuál falló.
- Al confirmarse se guarda el precio vigente, se calcula el total y se descuenta el stock.

## Estructura

```
backend/
  CafeteriaFiore/        configuración de Django (settings, urls)
  fiorecore/
    models.py            Categoria, Producto, Pedido, DetallePedido
    serializers.py       validaciones y reglas de negocio de la API
    views.py             endpoints (ViewSets) y control de acceso
    permissions.py       solo el encargado modifica el catálogo
    roles.py             rol de cada usuario: encargado (is_staff), barista (grupo) o cliente
    fixtures/            datos de prueba
  build.sh               script de despliegue en Render
frontend/
  src/api/cliente.js     peticiones con JWT y renovación automática del token
  src/auth/              sesión (AuthContext) y rutas protegidas por rol
  src/carrito/           carrito del cliente
  src/pages/             pantallas del cliente y del encargado
render.yaml              blueprint de Render (API + PostgreSQL)
netlify.toml             build del front end y redirección de rutas de React
```

## Despliegue

1. **Back end en Render:** New → Blueprint → elegir este repositorio. `render.yaml` crea el servicio web y la base PostgreSQL, genera la `SECRET_KEY` y deja `DEBUG=False`. `build.sh` instala las dependencias, ejecuta `collectstatic` y las migraciones, y carga los datos de prueba solo la primera vez.
2. **Front end en Netlify:** Import from GitHub → este repositorio (`netlify.toml` ya define la carpeta y el comando de build). En las variables de entorno, `VITE_API_URL` = `https://<api>.onrender.com/api`.
3. En Render, `CORS_ALLOWED_ORIGINS` = la URL de Netlify (sin barra final).
