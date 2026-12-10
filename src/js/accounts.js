import { getAccountsByUser, updateAccount } from "./api.js";

const listaCuentas = document.getElementById("account-list");

// Hasta que tengamos inicio de sesión, usamos el usuario de prueba 1 de db.json.
const idUsuarioDemo = 1;
const formatoMoneda = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
});

let cuentas = [];

function crearElementoTexto(tipo, clase, texto) {
    const elemento = document.createElement(tipo);
    elemento.className = clase;
    elemento.textContent = texto;
    return elemento;
}

function mostrarCuentas() {
    listaCuentas.innerHTML = "";

    if (cuentas.length === 0) {
        const mensaje = crearElementoTexto(
            "p",
            "account-message",
            "No tienes cuentas para mostrar."
        );
        listaCuentas.appendChild(mensaje);
        return;
    }

    for (let i = 0; i < cuentas.length; i++) {
        const cuenta = cuentas[i];
        const numeroCuenta = String(cuenta.number);

        let tipoCuenta = "Cuenta de ahorros";
        if (cuenta.type === "checking") {
            tipoCuenta = "Cuenta corriente";
        }

        let textoEstado = "Estado desconocido";
        let claseEstado = "account-status";
        let textoBoton = "Estado no válido";
        let claseBoton = "btn-primary account-button";
        let puedeCambiarEstado = false;

        if (cuenta.status === "active") {
            textoEstado = "Activa";
            claseEstado += " status-active";
            textoBoton = "Bloquear cuenta";
            puedeCambiarEstado = true;
        } else if (cuenta.status === "blocked") {
            textoEstado = "Bloqueada";
            claseEstado += " status-blocked";
            claseBoton += " unblock-button";
            textoBoton = "Desbloquear cuenta";
            puedeCambiarEstado = true;
        }

        const tarjeta = document.createElement("article");
        tarjeta.className = "account-card card animate__animated animate__fadeIn";

        const encabezado = document.createElement("div");
        encabezado.className = "account-header";
        encabezado.appendChild(
            crearElementoTexto("h3", "text-xl font-bold", tipoCuenta)
        );
        encabezado.appendChild(
            crearElementoTexto("span", claseEstado, textoEstado)
        );

        tarjeta.appendChild(encabezado);
        tarjeta.appendChild(
            crearElementoTexto(
                "p",
                "account-number",
                "**** " + numeroCuenta.slice(-4)
            )
        );
        tarjeta.appendChild(
            crearElementoTexto(
                "p",
                "text-xl font-bold",
                formatoMoneda.format(Number(cuenta.balance))
            )
        );

        const pieTarjeta = document.createElement("div");
        pieTarjeta.className = "account-footer";

        const boton = document.createElement("button");
        boton.type = "button";
        boton.className = claseBoton;
        boton.textContent = textoBoton;
        boton.disabled = !puedeCambiarEstado;
        boton.setAttribute(
            "aria-label",
            textoBoton + " terminada en " + numeroCuenta.slice(-4)
        );
        boton.addEventListener("click", function () {
            cambiarEstadoCuenta(cuenta, boton);
        });

        pieTarjeta.appendChild(boton);
        tarjeta.appendChild(pieTarjeta);
        listaCuentas.appendChild(tarjeta);
    }
}

async function cargarCuentas() {
    listaCuentas.innerHTML = "";
    listaCuentas.appendChild(
        crearElementoTexto("p", "account-message", "Cargando tus cuentas...")
    );

    try {
        cuentas = await getAccountsByUser(idUsuarioDemo);
        mostrarCuentas();
    } catch (error) {
        listaCuentas.innerHTML = "";
        listaCuentas.appendChild(
            crearElementoTexto(
                "p",
                "account-message",
                "No fue posible cargar tus cuentas. Verifica que JSON Server esté activo e inténtalo de nuevo."
            )
        );

        const botonReintentar = crearElementoTexto(
            "button",
            "btn-primary account-button",
            "Reintentar"
        );
        botonReintentar.type = "button";
        botonReintentar.addEventListener("click", cargarCuentas);
        listaCuentas.appendChild(botonReintentar);
    }
}

async function cambiarEstadoCuenta(cuenta, boton) {
    let nuevoEstado = "active";
    let accion = "desbloquear";
    let colorConfirmacion = "#16865c";

    if (cuenta.status === "active") {
        nuevoEstado = "blocked";
        accion = "bloquear";
        colorConfirmacion = "#a4261d";
    }

    boton.disabled = true;

    const confirmacion = await Swal.fire({
        icon: "warning",
        title: "¿Quieres " + accion + " esta cuenta?",
        text: "Cuenta terminada en " + String(cuenta.number).slice(-4) + ".",
        showCancelButton: true,
        confirmButtonText: "Sí, " + accion,
        cancelButtonText: "Cancelar",
        confirmButtonColor: colorConfirmacion,
        reverseButtons: true,
    });

    // Si cancela, el estado no cambia y puede volver a usar el botón.
    if (!confirmacion.isConfirmed) {
        boton.disabled = false;
        return;
    }

    try {
        await updateAccount(cuenta.id, { status: nuevoEstado });
        cuenta.status = nuevoEstado;
        mostrarCuentas();

        let tituloExito = "Cuenta desbloqueada";
        if (nuevoEstado === "blocked") {
            tituloExito = "Cuenta bloqueada";
        }

        await Swal.fire({
            icon: "success",
            title: tituloExito,
            text: "El estado de la cuenta se actualizó correctamente.",
        });
    } catch (error) {
        boton.disabled = false;
        await Swal.fire({
            icon: "error",
            title: "No se pudo actualizar la cuenta",
            text: "Verifica tu conexión e inténtalo de nuevo.",
        });
    }
}

cargarCuentas();
