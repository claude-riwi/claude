// FLUJO CAMBIO CONTRASENA: [1] Valida coincidencia -> [2] GET /users/:id + verifyPassword -> [3] hashPassword (PBKDF2) -> [4] PATCH /users/:id.

import { getUserById, updateUser } from "../../services/api.js";
import { hashPassword, verifyPassword } from "../../shared/crypto.js";

// Obtener el usuario que inició sesión
const usuarioSesion = JSON.parse(
    localStorage.getItem("user") || sessionStorage.getItem("user") || "null"
);

const formularioContrasena = document.getElementById("formContrasena");
const botonCambiar = document.getElementById("btnCambiarContrasena");

formularioContrasena.addEventListener("submit", async function (event) {
    event.preventDefault();

    const actual = document.getElementById("contrasenaActual").value;
    const nueva = document.getElementById("contrasenaNueva").value;
    const confirmacion = document.getElementById("confirmarContrasena").value;

    if (nueva !== confirmacion) {
        Swal.fire({
            icon: "error",
            title: "Las contraseñas no coinciden",
            text: "Escribe la misma contraseña nueva en los dos campos."
        });
        return;
    }

    if (nueva === actual) {
        Swal.fire({
            icon: "error",
            title: "Contraseña repetida",
            text: "La nueva contraseña debe ser diferente a la actual."
        });
        return;
    }

    botonCambiar.disabled = true;

    try {
        // Traer la contraseña guardada en db.json y compararla con la actual
        const usuario = await getUserById(usuarioSesion.id);
        const esCorrecta = await verifyPassword(actual, usuario.password);

        if (!esCorrecta) {
            Swal.fire({
                icon: "error",
                title: "Contraseña incorrecta",
                text: "La contraseña actual no es correcta."
            });
            return;
        }

        const contrasenaCifrada = await hashPassword(nueva);

        await updateUser(usuario.id, { password: contrasenaCifrada });

        formularioContrasena.reset();

        Swal.fire({
            icon: "success",
            title: "Contraseña actualizada",
            text: "Tu contraseña se cambió correctamente."
        });

    } catch (error) {
        console.error("Error al cambiar la contraseña:", error);

        Swal.fire({
            icon: "error",
            title: "Error",
            text: "No fue posible cambiar tu contraseña. Intenta nuevamente."
        });

    } finally {
        botonCambiar.disabled = false;
    }
});
