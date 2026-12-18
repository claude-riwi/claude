// FLUJO LOGIN (CORREO): [1] GET /users?email -> [2] verifyPassword (PBKDF2) -> [3] Guarda sesion sin password en sessionStorage -> [4] Redirige a ./dashboard.html.

import { getUserByEmail } from "../../services/api.js";
import { verifyPassword } from "../../shared/crypto.js";

const formulario = document.getElementById("formularioLogin");
const botonLogin = document.getElementById("botonLogin");

formulario.addEventListener("submit", async function (event) {
    event.preventDefault();

    const correo = document.getElementById("correo").value.trim().toLowerCase();
    const contrasena = document.getElementById("contrasena").value;
    botonLogin.disabled = true;
    let usuarios = [];

    try {
        usuarios = await getUserByEmail(correo);
    } catch (error) {
        await Swal.fire({
            icon: "error",
            title: "Error al iniciar sesión",
            text: "No fue posible conectar con el servidor. Inténtalo de nuevo.",
        });
        botonLogin.disabled = false;
        return;
    }

    let usuarioEncontrado = null;
    for (let i = 0; i < usuarios.length; i++) {
        if (await verifyPassword(contrasena, usuarios[i].password)) {
            usuarioEncontrado = usuarios[i];
            break;
        }
    }

    if (usuarioEncontrado === null) {
        await Swal.fire({
            icon: "error",
            title: "No se pudo iniciar sesión",
            text: "Revisa el correo y la contraseña e inténtalo de nuevo.",
        });
        botonLogin.disabled = false;
        return;
    }

    try {
        sessionStorage.setItem(
            "user",
            JSON.stringify({
                id: usuarioEncontrado.id,
                name: usuarioEncontrado.name,
                email: usuarioEncontrado.email,
            })
        );
    } catch (error) {
        await Swal.fire({
            icon: "error",
            title: "Error al guardar la sesión",
            text: "No se pudo guardar la sesión en este navegador.",
        });
        botonLogin.disabled = false;
        return;
    }

    window.location.href = "./dashboard.html";
});