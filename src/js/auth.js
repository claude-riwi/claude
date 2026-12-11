
import { getUserByDocument } from "./api.js";

// Formulario de inicio de sesión
const loginForm = document.getElementById("login-form");

// Iniciar sesión
if (loginForm) {
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const documentNumber = document
      .getElementById("documento")
      .value.trim();

    const password = document
      .getElementById("password")
      .value;

    try {
      const users = await getUserByDocument(documentNumber);

      const user = users.find(
        (item) => item.password === password
      );

      if (!user) {
        Swal.fire({
          icon: "error",
          title: "Datos incorrectos",
          text: "Verifica tu documento y contraseña.",
        });

        return;
      }

      // Guardar la sesión sin almacenar la contraseña
      const loggedUser = {
        id: user.id,
        name: user.name,
        document: user.document,
        email: user.email,
        role: user.role,
      };

      localStorage.setItem("user", JSON.stringify(loggedUser));

      // Redirigir al dashboard
      window.location.href = "./src/pages/dashboard.html";

    } catch (error) {
      console.error("Error al iniciar sesión:", error);

      Swal.fire({
        icon: "error",
        title: "Error de conexión",
        text: "No se pudo conectar con el servidor.",
      });
    }
  });
}
