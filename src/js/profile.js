import { getUserById, updateUser } from "./api.js";
import {
    fechaMaximaPermitida,
    normalizarCorreo,
    camposCompletos,
    fechaNacimientoValida,
    esMayorDeEdad,
    correoDisponible
} from "./validaciones-perfil.js";

// Obtener la sesión activa y saber dónde está guardada
const almacenamiento = localStorage.getItem("user") ? localStorage : sessionStorage;
const usuarioSesion = JSON.parse(almacenamiento.getItem("user") || "null");

const formulario = document.getElementById("formPerfil");
const campoNombre = document.getElementById("nombre");
const campoDocumento = document.getElementById("documento");
const campoFecha = document.getElementById("fechaNacimiento");
const campoCorreo = document.getElementById("correo");
const campoTelefono = document.getElementById("telefono");
const botonEditar = document.getElementById("btnEditar");
const botonCancelar = document.getElementById("btnCancelar");
const botonGuardar = document.getElementById("btnGuardar");

// Campos que el usuario puede modificar
const camposEditables = [campoNombre, campoFecha, campoCorreo, campoTelefono];

// Datos del usuario tal como están guardados en el servidor
let usuarioActual = null;

campoFecha.max = fechaMaximaPermitida();

function mostrarDatos(usuario) {
    document.getElementById("profile-heading").textContent = usuario.name;
    document.getElementById("profile-subtitle").textContent = usuario.email;

    campoNombre.value = usuario.name || "";
    campoDocumento.value = usuario.document || "";
    campoFecha.value = usuario.birthDate || "";
    campoCorreo.value = usuario.email || "";
    campoTelefono.value = usuario.phone || "";
}

function cambiarModoEdicion(editando) {
    camposEditables.forEach((campo) => {
        campo.disabled = !editando;
    });

    botonEditar.classList.toggle("hidden", editando);
    botonCancelar.classList.toggle("hidden", !editando);
    botonGuardar.classList.toggle("hidden", !editando);

    document.getElementById("profile-mode").textContent = editando
        ? "Modo edición"
        : "Modo lectura";

    if (editando) {
        campoNombre.focus();
    }
}

// Actualizar la sesión para que el resto de la app muestre los datos nuevos
function actualizarSesion(usuario) {
    const sesion = JSON.parse(almacenamiento.getItem("user") || "{}");

    sesion.name = usuario.name;
    sesion.email = usuario.email;

    almacenamiento.setItem("user", JSON.stringify(sesion));
}

async function cargarPerfil() {
    try {
        usuarioActual = await getUserById(usuarioSesion.id);
        mostrarDatos(usuarioActual);
        botonEditar.disabled = false;

    } catch (error) {
        Swal.fire({
            icon: "error",
            title: "Error de conexión",
            text: "No se pudo cargar tu información. Verifica que JSON Server esté activo."
        });
    }
}

botonEditar.addEventListener("click", function () {
    cambiarModoEdicion(true);
});

// Cancelar descarta los cambios y restaura los datos guardados
botonCancelar.addEventListener("click", function () {
    mostrarDatos(usuarioActual);
    cambiarModoEdicion(false);
});

formulario.addEventListener("submit", async function (event) {
    event.preventDefault();

    const nombre = campoNombre.value.trim();
    const fecha = campoFecha.value;
    const correo = normalizarCorreo(campoCorreo.value);
    const telefono = campoTelefono.value.trim();

    if (!camposCompletos({ nombre, fecha, correo, telefono })) {
        Swal.fire({
            icon: "error",
            title: "Campos incompletos",
            text: "Completa todos los campos obligatorios."
        });
        return;
    }

    if (!fechaNacimientoValida(fecha)) {
        Swal.fire({
            icon: "error",
            title: "Fecha no válida",
            text: "Ingresa una fecha de nacimiento válida."
        });
        return;
    }

    if (!esMayorDeEdad(fecha)) {
        Swal.fire({
            icon: "warning",
            title: "Actualización no permitida",
            text: "Debes ser mayor de edad. Acude a la oficina más cercana para actualizar tus datos."
        });
        return;
    }

    botonGuardar.disabled = true;

    try {
        if (!(await correoDisponible(correo, usuarioActual.id))) {
            Swal.fire({
                icon: "error",
                title: "Correo registrado",
                text: "Este correo electrónico ya está registrado."
            });
            return;
        }

        const usuarioActualizado = await updateUser(usuarioActual.id, {
            name: nombre,
            birthDate: fecha,
            email: correo,
            phone: telefono
        });

        usuarioActual = usuarioActualizado;
        actualizarSesion(usuarioActualizado);
        mostrarDatos(usuarioActualizado);
        cambiarModoEdicion(false);

        Swal.fire({
            icon: "success",
            title: "Datos actualizados",
            text: "Tu información personal se guardó correctamente."
        });

    } catch (error) {
        Swal.fire({
            icon: "error",
            title: "Error",
            text: "No fue posible actualizar tus datos. Intenta nuevamente."
        });

    } finally {
        botonGuardar.disabled = false;
    }
});

if (usuarioSesion && usuarioSesion.id) {
    cargarPerfil();
}
