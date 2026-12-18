# Banco Digital Claude

Prototipo de banca en línea hecho como proyecto académico. Permite registrarse, iniciar sesión, ver las cuentas y sus movimientos, hacer transferencias y administrar el perfil.
Usa json-server como backend simulado, así que todos los datos se guardan en el archivo `db.json`.

## Tecnologías

- HTML
- TailwindCSS (por CDN)
- JavaScript con ES Modules
- SweetAlert2 (por CDN)
- json-server 0.17.4

## Instalación y ejecución

Se necesita tener instalado [Node.js](https://nodejs.org/) y Visual Studio Code con la extensión Live Server.

1. Clonar el repositorio:

   ```bash
   git clone https://github.com/claude-riwi/claude.git
   cd claude
   ```

2. Instalar las dependencias:

   ```bash
   npm install
   ```

3. Levantar el backend simulado (queda en `http://localhost:3000`):

   ```bash
   npm run server
   ```

   Esta terminal debe quedar abierta mientras se usa la aplicación.

4. Abrir la carpeta del proyecto en Visual Studio Code, dar clic derecho sobre `index.html` y elegir **Open with Live Server**.

5. La aplicación se abre en el navegador en `http://127.0.0.1:5500/index.html`. Iniciar sesión con uno de los usuarios de prueba.

> La aplicación no funciona si se abre `index.html` con doble clic, porque el navegador bloquea los ES Modules cuando la página no viene de un servidor.

## Usuarios de prueba

Se inicia sesión con el número de documento y la contraseña.

| Nombre | Documento | Contraseña |
|---|---|---|
| Laura Gómez | 1000000001 | Demo1234* |
| Carlos Ruiz | 1000000002 | Demo1234* |
| Sofía Torres | 1000000003 | Demo1234* |

## Funcionalidades

- **Acceso:** inicio de sesión con documento y contraseña, registro de usuarios mayores de edad y cierre de sesión. Las páginas privadas solo se ven con la sesión iniciada.
- **Dashboard:** saldo total, cuentas del usuario, detalle de cada cuenta y sus últimos movimientos con comprobante.
- **Cuentas:** apertura de cuentas de ahorros o corriente, y bloqueo y desbloqueo con confirmación.
- **Operaciones:** depósitos, retiros, transferencias entre cuentas propias y transferencias a terceros.
- **Historial:** todos los movimientos, con filtros por cuenta, tipo y fechas, y con paginación.
- **Perfil:** edición del nombre, el correo y el teléfono, y cambio de contraseña validando la actual.
- **Otros:** modo claro y oscuro, y un asistente virtual de ayuda en la página de inicio.

## Guía de marca

### Colores

Los colores están definidos como variables en `src/styles/styles.css`.

| Color | Código | Uso |
|---|---|---|
| Azul oscuro | `#072146` | Textos principales y fondo del logo |
| Azul corporativo | `#004481` | Botones principales |
| Azul interactivo | `#1464A5` | Enlaces y efecto al pasar el mouse |
| Turquesa | `#2DCCCD` | Color de acento y punto del logo |
| Gris claro | `#F4F4F4` | Fondo en modo claro |
| Azul noche | `#050D1A` | Fondo en modo oscuro |
| Azul tarjeta | `#0B192C` | Tarjetas en modo oscuro |

Para los estados se usan los colores de Tailwind: verde (`emerald`) para cuentas activas e ingresos, y rojo (`red`) para cuentas bloqueadas y egresos.

### Tipografía

Plus Jakarta Sans, de Google Fonts, con pesos de 400 a 800. Si no carga, se usa la fuente del sistema.

### Logo

Una nube blanca con una línea turquesa, dentro de un cuadrado de esquinas redondeadas color `#072146`. Al lado va el texto **BDC.**, con el punto en turquesa. El logo está hecho en SVG dentro del HTML de cada página.

### Modo de color

La aplicación abre en modo oscuro. El botón del sol o la luna cambia al modo claro, y la elección se guarda en el navegador.

### Tono de los mensajes

Los mensajes tratan al usuario de "tú" y son cortos y directos. Siempre dicen qué pasó y, si hubo un error, qué hacer. Por ejemplo:

- "Tu contraseña se cambió correctamente."
- "Verifica tu conexión e inténtalo de nuevo."
- "No tienes saldo suficiente en la cuenta de origen."

## Decisiones técnicas

- **json-server como backend simulado.** Permite tener una API REST con un archivo `db.json` sin programar un servidor. Limitación: no tiene seguridad, así que cualquiera puede consultar o modificar los datos con una petición directa.
- **Contraseñas con PBKDF2.** Las contraseñas se guardan cifradas con PBKDF2-SHA256 y una sal distinta para cada usuario, usando la Web Crypto API del navegador (`src/shared/crypto.js`). Limitación: el cifrado y la verificación se hacen en el navegador, y los hashes se pueden descargar desde `/users`. En un sistema real esto se hace en el servidor.
- **JavaScript con ES Modules.** Cada página carga solo los archivos que necesita, y las funciones se comparten con `import` y `export`. Limitación: la aplicación necesita un servidor (Live Server) para abrirse.
- **Tailwind por CDN.** No hace falta instalar ni compilar nada para usar los estilos. Limitación: necesita internet, y Tailwind no recomienda usar el CDN en producción.
- **SweetAlert2 para los mensajes.** Muestra alertas y confirmaciones más claras que `alert()` y `confirm()` del navegador.
- **Sesión en localStorage.** Al iniciar sesión se guardan los datos básicos del usuario (nunca la contraseña) y las páginas privadas revisan que existan. Limitación: el usuario puede editar esos datos desde el navegador, así que no es una sesión segura.

## Cambiar de backend

Todas las peticiones de la aplicación pasan por `src/services/api.js`, y la dirección del servidor está en un solo lugar: `src/services/config.js`.

Para usar otro backend, basta con cambiar `API_URL`:

```js
// src/services/config.js
export const API_URL = "http://localhost:3000";
```

Por ejemplo, para un servidor en otra dirección:

```js
// src/services/config.js
export const API_URL = "https://mi-servidor.com/api";
```

El nuevo backend debe tener las mismas rutas que usa `api.js` (`/users`, `/accounts` y `/transactions`), aceptar los mismos filtros (por ejemplo `?userId=` o `?document=`) y responder en JSON.

## Gestión ágil

El proyecto se organizó en Jira en dos sprints.

### Sprint 1 (5 al 10 de diciembre)

![Backlog del Sprint 1 en Jira con 11 historias de configuración, autenticación, dashboard y cuentas](docs/img/jira-backlog-sprint-1.png)

### Sprint 2 (11 al 17 de diciembre)

![Backlog del Sprint 2 en Jira con 14 historias de operaciones, historial, perfil y documentación](docs/img/jira-backlog-sprint-2.png)

## Retrospectiva

### Qué salió bien

- Cada tarea se hizo en su propia rama y se unió a `develop` con un Pull Request.
- Dividir el trabajo en dos sprints en Jira ayudó a saber qué faltaba y quién tenía cada tarea.
- Probar los cambios en el navegador antes de subirlos ayudó a detectar errores antes de unirlos a `develop`.

### Qué se puede mejorar

- Algunas ramas pasaron varios días sin actualizarse con `develop`, y eso generó conflictos al unirlas.
- Resolver conflictos tomó tiempo y obligó a revisar otra vez código que ya estaba terminado.
- La revisión de los Pull Requests a veces fue rápida y no siempre incluyó probar el cambio.

### Acciones para el próximo sprint

- Actualizar la rama con `develop` antes de abrir cada Pull Request.
- Pedir que otra persona del equipo revise y pruebe cada Pull Request antes de unirlo.
- Después de resolver un conflicto, probar la aplicación completa y no solo la parte que se cambió.

## Equipo

- Sergio Arango Jaramillo
- Andrea Arias Cantillo
- Miguel Ángel Echavarría Cabrera
- Juliana del Carmen Castellar Pretel
