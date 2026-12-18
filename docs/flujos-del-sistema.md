# Arquitectura y Flujos del Sistema — Banco Digital Claude (BDC)

## 1. Estructura de carpetas reorganizada

El proyecto separa **vistas HTML**, **módulos por dominio**, **servicios HTTP** y **utilidades compartidas** para facilitar mantenimiento, lectura y trabajo en equipo:

```text
banco-digital-claude/
├── index.html                           # Login principal por documento + Chatbot
├── db.json                              # Base de datos mock (json-server puerto 3000)
├── package.json                         # Script "server": json-server --watch db.json --port 3000
├── docs/
│   ├── flujos-del-sistema.md            # Este documento
│   └── img/                             # Capturas de backlog Jira
├── pages/                               # Vistas HTML de la aplicación
│   ├── register.html
│   ├── login.html
│   ├── dashboard.html
│   ├── accounts.html
│   ├── operations.html
│   ├── history.html
│   └── profile.html
└── src/
    ├── styles/
    │   └── styles.css                   # Variables BDC, animaciones y soporte dark mode
    ├── services/
    │   ├── config.js                    # API_URL base de json-server
    │   └── api.js                       # Peticiones GET / POST / PATCH encapsuladas
    ├── shared/
    │   ├── crypto.js                    # PBKDF2-HMAC-SHA256 (600.000 iteraciones + salt 16B)
    │   ├── session.js                   # Protección de rutas privadas y cierre de sesión
    │   └── theme.js                     # Alternancia y persistencia de modo oscuro/claro
    └── modules/
        ├── auth/                        # auth.js, login.js, register.js
        ├── chatbot/                     # chatbot.js
        ├── accounts/                    # accounts.js
        ├── dashboard/                   # dashboard.js
        ├── operations/                  # operations.js
        ├── history/                     # history.js
        └── profile/                     # profile.js, validaciones-perfil.js, cambio-contrasena.js
```

---

## 2. Flujo de la capa de datos y utilidades compartidas

### Servicios HTTP (`src/services/config.js` y `src/services/api.js`)
- `config.js` exporta `API_URL` (`http://localhost:3000`).
- `api.js` centraliza todas las peticiones con `fetch` y cabeceras JSON hacia las 3 colecciones de `db.json`:
  - **Usuarios (`/users`):** `getUsers`, `getUserById`, `getUserByEmail`, `getUserByDocument`, `createUser` (`POST`), `updateUser` (`PATCH`).
  - **Cuentas (`/accounts`):** `getAccountsByUser`, `getAccountByNumber`, `createAccount` (`POST`), `updateAccount` (`PATCH`).
  - **Movimientos (`/transactions`):** `getTransactions`, `getTransactionsByAccount`, `createTransaction` (`POST`).

### Seguridad de contraseñas (`src/shared/crypto.js`)
- **`hashPassword(plainText)`:** genera un *salt* aleatorio de 16 bytes (`crypto.getRandomValues`) y deriva una clave de 256 bits con **PBKDF2-HMAC-SHA256** a **600.000 iteraciones** (`crypto.subtle.deriveBits`), devolviendo `pbkdf2_sha256$600000$<saltHex>$<hashHex>`.
- **`verifyPassword(plainText, storedHash)`:** separa algoritmo, iteraciones, *salt* y hash guardado, vuelve a derivar la contraseña ingresada y compara en tiempo constante.

### Sesión y tema (`src/shared/session.js` y `src/shared/theme.js`)
- **`session.js`:** al cargar cualquier vista en `pages/`, revisa `localStorage` o `sessionStorage`. Si no existe `user` con `id`, redirige a `../index.html`. Al pulsar `#logout-button`, pide confirmación con SweetAlert2, limpia ambos almacenamientos y vuelve a `../index.html`.
- **`theme.js`:** lee `bdc-theme` en `localStorage` (modo oscuro por defecto), aplica o quita la clase `.dark` en `<html>` y enlaza el botón `#theme-toggle`.

---

## 3. Flujos funcionales por módulo

### 3.1 Registro de clientes (`pages/register.html` → `src/modules/auth/register.js`)
1. El cliente completa el formulario (`#formRegistro`).
2. El frontend valida fecha de nacimiento válida y edad mínima de 18 años.
3. Consulta en paralelo duplicados en `json-server`: `GET /users?email=...` y `GET /users?document=...`.
4. Si no existen duplicados, llama a `hashPassword(password)` en `src/shared/crypto.js`.
5. Envía `POST /users` con la contraseña hasheada y rol `"client"`.
6. Muestra alerta de éxito con SweetAlert2 y redirige a `../index.html`.

### 3.2 Inicio de sesión (`index.html` → `auth.js` | `pages/login.html` → `login.js`)
1. El cliente ingresa documento y contraseña en `index.html` (o correo y contraseña en `pages/login.html`).
2. El frontend consulta `GET /users?document=...` (o `GET /users?email=...`).
3. Recorre los resultados llamando a `verifyPassword(password, user.password)`.
4. Si coincide, guarda en `localStorage` (en `auth.js`) o `sessionStorage` (en `login.js`) un objeto `user` **sin la propiedad `password`**.
5. Redirige al panel principal (`./pages/dashboard.html` o `./dashboard.html`).

### 3.3 Asistente virtual (`index.html` → `src/modules/chatbot/chatbot.js`)
1. El usuario abre el panel desde el botón flotante (`#chatbot-toggle`) o el enlace de ayuda (`#chatbot-header-button`).
2. Escribe una consulta o pulsa una sugerencia rápida (`data-question`).
3. El módulo normaliza el texto (minúsculas, sin tildes ni signos) y busca coincidencias en `bankKnowledge`.
4. Renderiza la respuesta en `#chatbot-messages` y permite reiniciar la conversación con `#chatbot-new-chat`.

### 3.4 Panel principal y bloqueo de cuentas (`pages/dashboard.html` → `src/modules/dashboard/dashboard.js`)
1. Verifica la sesión y consulta `GET /accounts?userId=...`.
2. Calcula el **saldo total consolidado** sumando el balance de todas las cuentas del cliente.
3. Renderiza las tarjetas de cuentas en `#accounts-container`; al seleccionar una cuenta:
   - Muestra el panel de detalle (`#account-detail`) con tipo, número enmascarado, estado y saldo.
   - Consulta `GET /transactions?accountId=...` para mostrar los últimos movimientos y abrir comprobantes detallados al hacer clic.
4. Al pulsar `#toggle-account-status`, pide confirmación SweetAlert2, ejecuta `PATCH /accounts/:id` alternando `status` entre `"active"` y `"blocked"`, y refresca la vista.

### 3.5 Gestión y apertura de cuentas (`pages/accounts.html` → `src/modules/accounts/accounts.js`)
1. Al entrar, consulta `GET /accounts?userId=...` y renderiza los productos registrados.
2. Para abrir una cuenta nueva (`#open-account-form`), el cliente elige Ahorros (`savings`) o Corriente (`checking`).
3. Genera un número único de 10 dígitos verificando con `GET /accounts?number=...` que no exista en `db.json`.
4. Envía `POST /accounts` con saldo inicial `0` y estado `"active"`.
5. Muestra confirmación y recarga el listado.

### 3.6 Operaciones bancarias (`pages/operations.html` → `src/modules/operations/operations.js`)
Al cargar, trae las cuentas del cliente (`GET /accounts?userId=...`) y puebla todos los selectores. El selector `#transfer-type` alterna entre 4 flujos:

| Operación | Validaciones clave | Peticiones a `json-server` | Resultado |
| :--- | :--- | :--- | :--- |
| **Transferencia propia** | Origen y destino distintos, ambas activas, monto entero > 0, saldo suficiente | `PATCH /accounts/:origen`, `PATCH /accounts/:destino`, `POST /transactions` (`transfer_out` + `transfer_in`) | Recarga cuentas y muestra resumen SweetAlert2 |
| **Transferencia a terceros** | Cuenta destino de 10 dígitos existente (`GET /accounts?number`), de otro usuario, ambas activas, saldo suficiente | `PATCH /accounts/:origen`, `PATCH /accounts/:destino`, `POST /transactions` (`transfer_out` + `transfer_in`) | Recarga cuentas y muestra comprobante |
| **Depósito propio** | Cuenta propia activa, monto numérico > 0 | `PATCH /accounts/:id`, `POST /transactions` (`deposit` con referencia; reversión si falla el `POST`) | Recarga cuentas y muestra comprobante con referencia `BDC-DEP-...` |
| **Retiro de dinero** | Cuenta propia activa, monto numérico > 0, fondos suficientes | `PATCH /accounts/:id`, `POST /transactions` (`withdrawal` con referencia; reversión si falla el `POST`) | Recarga cuentas y muestra comprobante con referencia `BDC-RET-...` |

### 3.7 Historial consolidado, filtros y CSV (`pages/history.html` → `src/modules/history/history.js`)
1. Consulta `GET /accounts?userId=...` y `GET /transactions`, filtrando solo los movimientos pertenecientes a las cuentas del usuario.
2. Permite combinar filtros por cuenta, tipo de movimiento y rango de fechas (desde / hasta).
3. Recalcula en vivo las tarjetas resumen (ingresos totales, egresos totales y balance neto) y pagina resultados de 10 en 10.
4. El botón `#download-csv` genera un archivo `.csv` en el navegador con los movimientos filtrados y dispara la descarga directa.

### 3.8 Perfil y cambio de contraseña (`pages/profile.html` → `src/modules/profile/`)
- **Edición de datos (`profile.js` + `validaciones-perfil.js`):**
  1. Carga los datos reales del usuario con `GET /users/:id`.
  2. Al pulsar `#btnEditar`, habilita nombre, correo y teléfono (documento y fecha de nacimiento permanecen bloqueados).
  3. Valida campos completos y disponibilidad del correo (`GET /users?email=...`).
  4. Envía `PATCH /users/:id`, actualiza el objeto `user` en storage y vuelve a modo lectura.
- **Cambio de contraseña (`cambio-contrasena.js`):**
  1. Valida que la nueva contraseña coincida con la confirmación y sea distinta a la actual.
  2. Consulta `GET /users/:id` y valida la contraseña actual con `verifyPassword()`.
  3. Genera el nuevo hash PBKDF2 con `hashPassword()`.
  4. Envía `PATCH /users/:id` con el nuevo hash y limpia el formulario.
