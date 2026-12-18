// FLUJO LOGIN (DOCUMENTO): [1] GET /users?document -> [2] verifyPassword (PBKDF2) -> [3] Guarda sesion sin password en localStorage -> [4] Redirige a ./pages/dashboard.html.

import { getUserByDocument } from "../../services/api.js";
import { verifyPassword } from "../../shared/crypto.js";

const loginForm = document.getElementById("login-form");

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

            let user = null;
            for (const item of users) {
                if (await verifyPassword(password, item.password)) {
                    user = item;
                    break;
                }
            }

            if (!user) {
                Swal.fire({
                    icon: "error",
                    title: "Datos incorrectos",
                    text: "Verifica tu documento y contraseña.",
                });

                return;
            }

            const loggedUser = {
                id: user.id,
                name: user.name,
                document: user.document,
                email: user.email,
                role: user.role,
            };

            localStorage.setItem("user", JSON.stringify(loggedUser));

            window.location.href = "./pages/dashboard.html";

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