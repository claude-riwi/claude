import { getAccountsByUser, updateAccount } from "./api.js";

const button = document.getElementById("toggle-account-status");
const statusElement = document.getElementById("detail-account-status");

function updateButtonState() {
    const status = statusElement.textContent.trim();

    if (status === "Activa") {
        button.textContent = "Bloquear cuenta";
        button.setAttribute("aria-label", "Bloquear cuenta seleccionada");
        button.disabled = false;
    } else if (status === "Bloqueada") {
        button.textContent = "Desbloquear cuenta";
        button.setAttribute("aria-label", "Desbloquear cuenta seleccionada");
        button.disabled = false;
    } else {
        button.textContent = "Cambiar estado";
        button.disabled = true;
    }
}

const statusObserver = new MutationObserver(updateButtonState);
statusObserver.observe(statusElement, {
    childList: true,
    characterData: true,
    subtree: true,
});

button.addEventListener("click", async function () {
    button.disabled = true;

    try {
        const selectedCard = document.querySelector(
            '#accounts-container [data-account-id][aria-pressed="true"]'
        );

        if (!selectedCard) {
            throw new Error("No hay una cuenta seleccionada.");
        }

        const storedUser =
            localStorage.getItem("user") || sessionStorage.getItem("user");

        if (!storedUser) {
            throw new Error("No se encontró la sesión del usuario.");
        }

        const user = JSON.parse(storedUser);
        if (!user || !user.id) {
            throw new Error("La sesión guardada no contiene un usuario válido.");
        }

        const accounts = await getAccountsByUser(user.id);
        const account = accounts.find(
            (item) => String(item.id) === selectedCard.dataset.accountId
        );

        if (!account) {
            throw new Error("No se encontró la cuenta seleccionada.");
        }

        let nextStatus;
        let action;
        let confirmationColor;

        if (account.status === "active") {
            nextStatus = "blocked";
            action = "bloquear";
            confirmationColor = "#a4261d";
        } else if (account.status === "blocked") {
            nextStatus = "active";
            action = "desbloquear";
            confirmationColor = "#16865c";
        } else {
            throw new Error("La cuenta tiene un estado no válido.");
        }

        const confirmation = await Swal.fire({
            icon: "warning",
            title: "¿Quieres " + action + " esta cuenta?",
            text: "Cuenta terminada en " + String(account.number).slice(-4) + ".",
            showCancelButton: true,
            confirmButtonText: "Sí, " + action,
            cancelButtonText: "Cancelar",
            confirmButtonColor: confirmationColor,
            reverseButtons: true,
        });

        if (!confirmation.isConfirmed) {
            updateButtonState();
            return;
        }

        await updateAccount(account.id, { status: nextStatus });
        await Swal.fire({
            icon: "success",
            title:
                nextStatus === "blocked"
                    ? "Cuenta bloqueada"
                    : "Cuenta desbloqueada",
            text: "El estado de la cuenta se actualizó correctamente.",
        });
        window.location.reload();
    } catch (error) {
        console.error("No se pudo cambiar el estado de la cuenta:", error);
        await Swal.fire({
            icon: "error",
            title: "No se pudo actualizar la cuenta",
            text: "Verifica tu conexión e inténtalo de nuevo.",
        });
        updateButtonState();
    }
});
