// FLUJO REGISTRO: [1] Valida edad >= 18 -> [2] Verifica duplicados (GET /users) -> [3] Hashea clave (PBKDF2) -> [4] POST /users -> [5] Redirige a ../index.html.

import {
    getUserByEmail,
    getUserByDocument,
    createUser
} from "../../services/api.js";
import { hashPassword } from "../../shared/crypto.js";

const formulario = document.getElementById("formRegistro");
const fechaNacimiento = document.getElementById("fechaNacimiento");
const botonRegistro = document.getElementById("btnRegistro");

fechaNacimiento.max = new Date().toISOString().split("T")[0];

function calcularEdad(fecha) {
    const nacimiento = new Date(fecha + "T00:00:00");
    const hoy = new Date();

    let edad = hoy.getFullYear() - nacimiento.getFullYear();

    const mes = hoy.getMonth() - nacimiento.getMonth();

    if (mes < 0 || (mes === 0 && hoy.getDate() < nacimiento.getDate())) {
        edad--;
    }

    return edad;
}

formulario.addEventListener("submit", async function(event) {
    event.preventDefault();

    const nombre = document.getElementById("nombre").value.trim();
    const documento = document.getElementById("documento").value.trim();
    const fecha = fechaNacimiento.value;
    const correo = document.getElementById("correo").value.trim().toLowerCase();
    const telefono = document.getElementById("telefono").value.trim();
    const password = document.getElementById("password").value;

    if (!fecha || new Date(fecha + "T00:00:00") > new Date(new Date().toDateString())) {
        Swal.fire({
            icon: "error",
            title: "Fecha no válida",
            text: "Ingresa una fecha de nacimiento válida."
        });
        return;
    }

    const edad = calcularEdad(fecha);

    if (edad < 18) {
        Swal.fire({
            icon: "warning",
            title: "Registro no permitido",
            text: "Debes acudir a la oficina más cercana para realizar tu registro."
        });
        return;
    }

    botonRegistro.disabled = true;

    try {
        const usuarioCorreo = await getUserByEmail(correo);
        const usuarioDocumento = await getUserByDocument(documento);

        if (usuarioCorreo.length > 0) {
            Swal.fire({
                icon: "error",
                title: "Correo registrado",
                text: "Este correo electrónico ya está registrado."
            });
            return;
        }

        if (usuarioDocumento.length > 0) {
            Swal.fire({
                icon: "error",
                title: "Documento registrado",
                text: "Este documento ya está registrado."
            });
            return;
        }

        const passwordHash = await hashPassword(password);

        const nuevoUsuario = {
            name: nombre,
            document: documento,
            birthDate: fecha,
            email: correo,
            phone: telefono,
            password: passwordHash,
            role: "client",
            createdAt: new Date().toISOString()
        };

        await createUser(nuevoUsuario);

        await Swal.fire({
            icon: "success",
            title: "Registro exitoso",
            text: "Tu cuenta ha sido creada correctamente."
        });

        window.location.href = "../index.html";

    } catch (error) {
        Swal.fire({
            icon: "error",
            title: "Error",
            text: "No fue posible completar el registro. Intenta nuevamente."
        });

    } finally {
        botonRegistro.disabled = false;
    }
});