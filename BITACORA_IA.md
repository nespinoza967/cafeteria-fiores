# Bitácora de uso de IA

**Herramienta:** Claude (agente de código en Claude Code), usada en modo agente: lee los archivos del proyecto, propone y escribe código, ejecuta comandos y prueba la aplicación en el navegador.

**Forma de trabajo:**
- Se avanzó una funcionalidad a la vez.
- Antes de cada commit se revisaron los cambios y se ejecutaron pruebas: peticiones a la API con el cliente de pruebas de Django y recorridos en el navegador con los usuarios de prueba.
- Cada commit lleva la etiqueta `[IA]` o `[SIN IA]`. El commit inicial (creación del proyecto, `.gitignore` y `requirements.txt`) se hizo sin IA.

## Registro por funcionalidad

| # | Lo que se solicitó | Lo que se obtuvo | Decisión |
|---|---|---|---|
| 1 | Modelos según el diagrama de la Eva 3 y Django Admin | `Categoria`, `Producto`, `Pedido` y `DetallePedido`, con las restricciones únicas, `on_delete=PROTECT` para impedir eliminaciones, validadores (CAF-000, precio y stock) y un admin con búsqueda, filtros y el detalle dentro del pedido | Aceptado. Se revisó que los tipos y relaciones coincidieran con el diagrama |
| 2 | Datos de prueba cargables | Fixture con 5 categorías, 22 productos (2 sin stock y 2 no disponibles), un encargado y dos clientes con contraseñas cifradas | Aceptado. Se probó con `loaddata` |
| 3 | Configurar DRF con prefijo `/api/` y paginación de 10 | Bloque `REST_FRAMEWORK` en settings y router bajo `/api/` | Aceptado. La vista navegable de DRF solo queda activa con `DEBUG=True` |
| 4 | Autenticación JWT con login, refresh y `/api/me/` | SimpleJWT con un token de acceso de 30 minutos, `IsAuthenticated` por defecto y `/api/me/` con el rol | Aceptado. Se comprobó el 401 sin token, con un token falso y con credenciales incorrectas |
| 5 | CRUD de categorías y productos con filtros, validaciones y 409 | ViewSets, permiso `EsEncargadoOSoloLectura` (403 al cliente), búsqueda y filtros por parámetros y un *mixin* que convierte `ProtectedError` en 409 | Aceptado **con correcciones** (errores 1 y 2) |
| 6 | Pedidos con las reglas de la Eva 3 | Serializer de creación todo o nada (transacción y `select_for_update`), acciones `cancelar` y `avanzar`, y filtrado por dueño (404 para pedidos ajenos) | Aceptado **con corrección** (error 3) |
| 7 | Proyecto React: login, renovación de token y rutas protegidas | Cliente HTTP que agrega el JWT y renueva el token ante un 401, `AuthContext`, `RutaProtegida` por rol y menú | Aceptado |
| 8 | Catálogo del cliente y carrito con contador | Catálogo con buscador, filtro, precios en CLP y agotados sin botón; carrito por usuario con el límite de 10 unidades y de stock | Aceptado **con correcciones** (errores 4 y 5) |
| 9 | Confirmación del pedido e historial con cancelación | Formulario con hora de retiro y observación que muestra los errores de la API bajo cada campo; historial con cancelación | Aceptado. Se probó el éxito simulando las 10:00 (ver el error 6) |
| 10 | Gestión de productos del encargado | Listado con filtros, formulario de crear y editar con los errores de la API por campo, y eliminación con un cuadro de confirmación (incluido el 409) | Aceptado. El formulario usa `noValidate` para que los errores mostrados vengan de la API |
| 11 | Pedidos del día del encargado | Pestañas por estado, botón "Pasar a …" según el `siguiente_estado` que entrega la API y actualización cada 30 s | Aceptado |
| 12 | Preparar el despliegue | `render.yaml`, `build.sh`, WhiteNoise, gunicorn, PostgreSQL, `netlify.toml` y `_redirects` | Aceptado. Se probó con `DEBUG=False` |
| 13 | Seguridad contra inyección SQL y de comandos | Explicación: el ORM parametriza las consultas y no se usa SQL a mano, `os.system` ni `eval`; se agregó una prueba con `' OR 1=1 --` en el buscador | Aceptado. La prueba devolvió 0 resultados y la tabla quedó intacta |
| 14 | Publicar la API en Render y el front end en Netlify | La IA configuró el Blueprint de Render y el sitio de Netlify (con `VITE_API_URL`), cambió `CORS_ALLOWED_ORIGINS` a la URL de Netlify y probó la página publicada de punta a punta | Aceptado **con corrección**: Netlify creó el sitio como *privado* y respondía 401 a los visitantes; se cambió la visibilidad a pública |
| 15 | Revisión exhaustiva de seguridad: inyección SQL, intentos de contraseña y datos expuestos en el front end | Revisión del código y del sitio publicado, y un límite de intentos en el login (ver la sección siguiente) | Aceptado. Nació de una revisión propia: la URL de la API se encontraba en segundos en el front end |
| 16 | Rediseño visual del front end | Verde claro sobre fondo pastel, portada en el login y el catálogo, tarjetas de producto, carrito con resumen, barra de avance de los pedidos y vista para celular | Aceptado **con correcciones**: un pedido Entregado no marcaba el último paso, y en celular el menú y las tarjetas se veían apretados |
| 17 | Crear cuenta con correo *(fuera de lo que pide la evaluación)*: contraseña de 8 caracteres con 1 mayúscula, 1 número y 1 carácter especial; requisitos en gris que pasen a verde o rojo al escribir; claves cifradas en la base | Endpoint `/api/auth/registro/`, validador `ContrasenaSeguraValidator`, login con usuario o correo y la pantalla `/registro` con la lista de requisitos en vivo (ver la sección siguiente) | Aceptado **con corrección** (error 8). Sin verificación del correo, porque requiere un servicio externo de envío |
| 18 | Rol `barista` para el personal que prepara los pedidos: `/api/me/` con el rol, los mismos permisos que el encargado sobre los pedidos y 403 al crear, editar o eliminar en el catálogo; un usuario de prueba con ese rol | Grupo `barista` (migración `0002_grupo_barista`), `fiorecore/roles.py` que decide el rol (encargado si `is_staff`, barista si está en el grupo, si no cliente), pedidos y `avanzar` abiertos a encargado y barista, usuario `barista` / `Barista123!` en `usuario_barista.json` que `cargar_datos_iniciales` crea también en una base que ya tenía datos (Render), y en React la pantalla de pedidos del día sin la de productos. 14 pruebas automáticas en `tests.py` | Aceptado. El barista **no** tiene `is_staff`: así no entra a Django Admin y el permiso del catálogo le responde 403 sin cambiarlo. Se probó en el navegador: entra a Pedidos del día, avanza un pedido y en Productos ve "Acceso denegado" |
| 19 | Que el barista vea el catálogo de productos como el encargado, pero sin poder hacer cambios | `ve_catalogo_completo()` en `roles.py`: encargado y barista reciben también los productos no disponibles y las categorías inactivas; en React, la ruta `/encargado/productos` abierta al barista y la página en modo lectura (título "Catálogo de productos", etiqueta "Solo lectura", sin "Nuevo producto", "Editar" ni "Eliminar"). Las rutas de crear y editar siguen solo para el encargado. 1 prueba automática más (15 en total) | Aceptado. Faltó en la fila 18: el barista no tenía cómo consultar precios, stock y disponibilidad. La API le sigue respondiendo 403 al modificar, así que ocultar los botones es solo comodidad, no la protección |

## Creación de cuentas

**Qué se pidió:** que cualquier persona pueda crear su cuenta con su correo, de forma sencilla, con una contraseña segura que se guarde cifrada.

**Decisiones:**
- **El correo es también el nombre de usuario.** El login acepta usuario o correo (`LoginSerializer`), así que los usuarios de prueba (`cliente1`, `encargado`) siguen funcionando igual.
- **Desde el registro solo se crean clientes.** El rol lo decide la API (`create_user` deja `is_staff=False`). Si alguien envía `is_staff: true` en la petición, se ignora.
- **No se verifica el correo con un enlace**, porque requiere un servicio externo de envío (SendGrid, Resend…). Queda como mejora futura.

**Reglas en la API** (las de React solo guían a la persona; la que decide es la API):
- **Contraseña:** `ContrasenaSeguraValidator` en `fiorecore/validators.py`, registrado en `AUTH_PASSWORD_VALIDATORS`, exige mínimo 8 caracteres, 1 mayúscula, 1 número y 1 carácter especial. Además se mantienen dos validadores de Django: que no se parezca al nombre o al correo, y que no sea una contraseña común. Por estar en `AUTH_PASSWORD_VALIDATORS`, la regla también aplica al cambiar contraseñas desde Django Admin.
- **Correo:** formato válido y único, sin distinguir mayúsculas.
- **Las dos contraseñas deben coincidir.**
- **Límite de 5 registros por minuto por IP** (429), para evitar la creación masiva de cuentas falsas.
- **El registro no exige token.** `authentication_classes = []` evita que un token viejo guardado en el navegador provoque un 401.

**Cifrado de las claves:** `create_user()` llama a `set_password()`, que guarda solo un hash **PBKDF2-SHA256 con 1.000.000 de iteraciones y una sal aleatoria**. Se comprobó en la base de datos que lo guardado tiene la forma `pbkdf2_sha256$1000000$<sal>$<hash>`, que el texto de la contraseña no aparece y que `check_password()` la reconoce. Por la sal, dos personas con la misma contraseña quedan con hashes distintos.

**Pantalla `/registro`:** bajo la contraseña hay una lista de requisitos (`RequisitosContrasena.jsx`). Cada requisito está en **gris** mientras el campo está vacío; al empezar a escribir, se pone en **verde ✓** si se cumple y en **rojo ✕** si falta. El botón "Crear cuenta" se activa cuando todo está en verde. Los errores que devuelve la API aparecen bajo cada campo, y al crear la cuenta se inicia sesión de inmediato.

**Pruebas realizadas:**

| Caso | Resultado |
|---|---|
| Contraseña `abc` | 400 con los 4 requisitos que faltan y *"Esta contraseña es demasiado común."* |
| `Cafeteria2026` (sin carácter especial) | 400: *"…al menos un carácter especial…"* |
| `Anaperez1!` con el correo `anaperez@gmail.com` | 400: demasiado similar al nombre de usuario |
| Contraseñas distintas / correo `ana@` | 400 en `password2` / en `email` |
| Correo ya registrado (`CLIENTE1@fiores.cl`) | 400: *"Ya existe una cuenta con este correo."* |
| Registro válido enviando además `is_staff: true` | 201 con los tokens; la cuenta quedó como **cliente** |
| Login con el correo escrito con otras mayúsculas | 200 |
| 7 registros seguidos | 5 respuestas 201 y luego 2 respuestas 429 |
| En el navegador: escribir `cafe2` | Rojo: 8 caracteres, mayúscula y especial; verde: número; gris: "coinciden" (aún vacío) |

## Revisión exhaustiva de seguridad

Al revisar la aplicación publicada se notó que la URL de la API y sus rutas (`/api/auth/login/`, `/api/pedidos/`…) se encontraban en segundos con las herramientas del navegador (F12 → Red). Se pidió a la IA una revisión completa de seguridad.

**Conclusión:** que la URL de la API sea visible es inevitable en cualquier aplicación React, porque el navegador necesita saber a dónde pedir los datos. Lo que no debe estar en el front end son los secretos, y la seguridad tiene que estar en el back end.

### 1. Inyección SQL
- Se buscaron en todo el código (42 archivos de back end y front end) usos de SQL escrito a mano: `.raw()`, `cursor()`, `.extra()` y `RawSQL`. **0 coincidencias:** todas las consultas pasan por el ORM de Django, que envía los datos del usuario como parámetros separados y nunca los pega dentro del SQL.
- **Prueba:** se buscó `' OR 1=1 --` en el catálogo. Respondió 0 resultados, porque se buscó como texto literal, y la tabla de productos siguió intacta (22 productos).
- Los filtros numéricos (`?categoria=`) se validan con `isdigit()` antes de usarse.

### 2. Inyección de comandos y de código
- Se buscaron `os.system`, `subprocess`, `eval(` y `exec(`. **0 coincidencias:** el back end nunca ejecuta comandos del sistema con datos del usuario.
- En React se buscaron `dangerouslySetInnerHTML` e `innerHTML`. **0 coincidencias:** React escapa todo el texto que muestra, lo que evita inyectar scripts (XSS).

### 3. Intentos de contraseña (fuerza bruta)
- **Problema:** como la URL del login es pública, alguien podría intentar adivinar contraseñas probando miles de veces.
- **Solución:** `LoginView` con `throttle_scope = 'login'` y `ScopedRateThrottle` de DRF, que permite **10 intentos por minuto**. Desde el intento 11 la API responde **429** (*"Solicitud fue regulada…"*) y React muestra *"Demasiados intentos. Espera un minuto y vuelve a intentarlo."* El límite se puede ajustar con la variable de entorno `LIMITE_LOGIN`.
- Además se limita cada usuario autenticado a 300 peticiones por minuto (`UserRateThrottle`).
- **Prueba:** 12 intentos fallidos seguidos dieron 10 respuestas 401 y luego 2 respuestas 429. Después de esperar, el login correcto volvió a responder 200.
- Las contraseñas se guardan cifradas (PBKDF2 de Django), también en los datos de prueba.

### 4. Datos expuestos en el front end
- Se revisó el código publicado (`dist/assets/*.js`): **no contiene** `SECRET_KEY`, `DATABASE_URL`, contraseñas de la base de datos ni las contraseñas de los usuarios de prueba.
- Lo único visible es `VITE_API_URL`, que es pública por diseño.
- `SECRET_KEY` la genera Render y `DATABASE_URL` la conecta Render; ninguna está en el repositorio (`.env` está en `.gitignore`).

### 5. Lo que protege la API aunque se conozca su URL
| Intento | Respuesta |
|---|---|
| Usar la API sin token o con un token falso o vencido | 401 |
| Un cliente que crea, edita o elimina productos o categorías | 403 |
| Un cliente que ve o cancela el pedido de otra persona | 404 (para la API, ese pedido "no existe") |
| Un cliente que avanza el estado de un pedido | 403 |
| Datos inválidos (precio, stock, código, hora, más de 10 unidades) | 400, validado en el back end aunque se salte React |
| Más de 10 intentos de login por minuto | 429 |

En producción, además, `DEBUG=False` (sin páginas de error con detalles internos), HTTPS forzado, cookies seguras y CORS que solo acepta `https://cafeteria-fiores.netlify.app`.

## Errores de la IA detectados y cómo se resolvieron

### Error 1: los mensajes de validación no eran los definidos
La IA puso los mensajes en los validadores del modelo (`MinValueValidator(100, 'El precio mínimo es $100.')`), pero la API respondía con el texto genérico de DRF: *"Asegúrese de que este valor es mayor o igual a 100."*

- **Causa:** DRF convierte esos validadores en `min_value`/`max_value` del campo del serializer, con su propio mensaje.
- **Cómo se detectó:** al probar un POST con precio 50 y stock -1.
- **Solución:** se definieron los mensajes en `extra_kwargs` → `error_messages` del `ProductoSerializer`.

### Error 2: un validador que nunca se ejecutaba
La IA agregó `validate_codigo()` para pasar el código a mayúsculas, de modo que `caf-001` se aceptara.

- **Causa:** en DRF los validadores del campo (la expresión regular `^CAF-\d{3}$`) se ejecutan **antes** que `validate_<campo>`, así que `caf-001` se rechazaba igual.
- **Solución:** se **descartó** el método para no dejar código engañoso. El código debe escribirse en mayúsculas.

### Error 3: código sin sentido en la acción `cancelar`
Al generar el `PedidoViewSet`, la IA dejó una línea inválida: `pedido = self.get_queryset().select_for_update(...).get_or_404 if False else None`. Además, el pedido se obtenía dos veces.

- **Cómo se detectó:** revisando el código generado antes de probarlo.
- **Solución:** se eliminó la línea y se dejó una sola consulta, `Pedido.objects.select_for_update().get(pk=self.get_object().pk)`. `get_object()` mantiene el 404 para pedidos ajenos y `select_for_update` bloquea la fila mientras se repone el stock.

### Error 4: después del login se redirigía a una página de otro rol
Al iniciar sesión como `cliente1` aparecía "Acceso denegado".

- **Causa:** el login volvía a la última ruta guardada en el historial del navegador (`/encargado/pedidos`, que había visitado el encargado).
- **Cómo se detectó:** al probar en el navegador.
- **Solución:** en `Login.jsx` solo se vuelve a la ruta pedida si corresponde al rol del usuario que entra; si no, va a `/`.

### Error 5: el carrito podía borrarse al cambiar de usuario
La primera versión de `CarritoContext` tenía dos `useEffect`: uno leía el carrito del usuario y el otro lo guardaba.

- **Causa:** al cambiar la clave del usuario, ambos se ejecutaban en el mismo render. El de guardar escribía el carrito anterior (vacío) sobre el carrito guardado del nuevo usuario antes de que se leyera.
- **Solución:** el carrito de cada usuario se monta como un componente aparte (`key={clave}`) que lee su estado inicial de `localStorage`, con un único efecto que guarda.

### Error 6: pruebas que dependían de la hora real
Las pruebas de creación de pedidos fallaban cuando se ejecutaban de noche, porque la regla de 08:00 a 18:00 rechaza cualquier hora.

- **Solución:** en las pruebas se simula la hora actual con `unittest.mock.patch` sobre `timezone.localtime`, en lugar de relajar la regla de la API.

### Error 7: un script de prueba que no se ejecutaba
Un script de pruebas enviado a `manage.py shell` por la tubería de PowerShell fallaba con `SyntaxError: invalid non-printable character U+FEFF`.

- **Causa:** PowerShell agrega una marca BOM al inicio del texto.
- **Solución:** ejecutar el archivo con `exec(open(..., encoding='utf-8').read())`.

### Error 8: la página quedó en blanco al volver arriba al cambiar de página
Para que cada pantalla se abra desde arriba, la IA agregó en `App.jsx` el efecto `useEffect(() => window.scrollTo(0, 0), [pathname])`. Al navegar, la aplicación quedó en blanco y la consola mostraba *"Uncaught TypeError: destroy is not a function"*.

- **Causa:** una función flecha sin llaves devuelve el resultado de `scrollTo`, y en Chromium reciente `scrollTo` devuelve una **promesa**. React trata lo que devuelve un efecto como su función de limpieza, y al intentar ejecutar la promesa como función, falla.
- **Cómo se detectó:** al probar el registro en el navegador, el menú desapareció y se revisó la consola.
- **Solución:** escribir el efecto con llaves para que no devuelva nada: `useEffect(() => { window.scrollTo(0, 0) }, [pathname])`. Se volvió a probar y la consola quedó sin errores.

## Limitaciones conocidas que se decidió no cambiar

- **El mensaje de código repetido** sale con el texto por defecto de Django (*"Ya existe producto con este codigo."*). Cambiarlo requiere modificar el modelo y crear una migración nueva, así que se dejó así.
- **La búsqueda no ignora tildes:** "sand" no encuentra "Sándwich". Es el comportamiento normal de `icontains` en SQLite y PostgreSQL.
- **El registro no verifica el correo:** cualquiera puede registrarse con un correo que no es suyo. Para evitarlo habría que enviar un enlace de confirmación con un servicio de correo externo.
- **El límite de intentos (login y registro) se guarda en la memoria del servidor.** Si Render reinicia el servicio, el contador vuelve a cero. Para un sistema real convendría guardarlo en Redis o en la base de datos.
