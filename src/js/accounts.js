import {
    getAccountsByUser,
    updateAccount,
    getAccountByNumber,
    createAccount
} from "./api.js";

const button = document.getElementById("toggle-account-status");
const statusElement = document.getElementById("detail-account-status");

if (button && statusElement) {
    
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

}


// ELEMENTOS PARA LA APERTURA DE CUENTAS
const form = document.getElementById("open-account-form");
const accountType = document.getElementById("account-type");
const openButton = document.getElementById("open-account-button");
const accountsContainer = document.getElementById("accounts-container");

// Obtener el usuario autenticado
const storedUser =
    localStorage.getItem("user") ||
    sessionStorage.getItem("user");

const currentUser = storedUser ? JSON.parse(storedUser) : null;

// Formatear dinero
function formatCurrency(amount) {
    return new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 0
    }).format(amount);
}

// Ocultar parte del número de cuenta
function maskAccountNumber(number) {
    return `****${String(number).slice(-4)}`;
}

// Mostrar el tipo de cuenta
function getAccountType(type) {
    return type === "savings"
        ? "Cuenta de Ahorros"
        : "Cuenta Corriente";
}

// GENERAR UN NÚMERO ÚNICO
async function generateAccountNumber() {

    let accountNumber;
    let existingAccount;

    do {

        const randomNumber = Math.floor(
            Math.random() * 10000000
        ).toString().padStart(7, "0");

        accountNumber = `400${randomNumber}`;

        existingAccount = await getAccountByNumber(accountNumber);

    } while (existingAccount.length > 0);

    return accountNumber;
}

// MOSTRAR TODAS LAS CUENTAS DEL USUARIO
async function loadAccounts() {

    try {

        const accounts = await getAccountsByUser(currentUser.id);

        if (accounts.length === 0) {

            accountsContainer.innerHTML = `
                <p class="text-sm text-gray-500">
                    Todavía no tienes cuentas bancarias.
                    ¡Abre tu primera cuenta!
                </p>
            `;

            return;
        }

        accountsContainer.innerHTML = accounts.map(account => {

            const isBlocked = account.status === "blocked";

            return `
                <article class="bg-white border-t-4
                    ${isBlocked ? "border-red-500" : "border-[#17649A]"}
                    rounded-xl shadow-sm p-5 flex flex-col gap-4">

                    <div class="flex items-start justify-between gap-2">

                        <div>
                            <h3 class="font-bold text-[#172B4D]">
                                ${getAccountType(account.type)}
                            </h3>

                            <p class="text-xs text-gray-500 font-mono mt-1">
                                ${maskAccountNumber(account.number)}
                            </p>
                        </div>

                        <span class="text-xs font-medium px-2.5 py-1 rounded-full border
                            ${isBlocked
                                ? "bg-red-50 text-red-700 border-red-200"
                                : "bg-emerald-50 text-emerald-700 border-emerald-200"}">

                            ${isBlocked ? "Bloqueada" : "Activa"}

                        </span>

                    </div>

                    <div class="pt-3 border-t border-gray-100">

                        <p class="text-xs text-gray-500">
                            Saldo disponible
                        </p>

                        <p class="text-xl font-bold text-[#121212] mt-1">
                            ${formatCurrency(account.balance)}
                        </p>

                    </div>

                </article>
            `;

        }).join("");

    } catch (error) {

        console.error("Error al cargar las cuentas:", error);

        accountsContainer.innerHTML = `
            <p class="text-sm text-red-600">
                No se pudieron cargar tus cuentas.
            </p>
        `;

    }

}

// ABRIR UNA NUEVA CUENTA
if (form && accountsContainer && currentUser?.id) {

    // Cargar las cuentas al entrar a la página
    loadAccounts();

    form.addEventListener("submit", async function (event) {

        event.preventDefault();

        const selectedType = accountType.value;

        if (!selectedType) {
            return;
        }

        openButton.disabled = true;
        openButton.textContent = "Abriendo cuenta...";

        try {

            // Generar número único
            const accountNumber = await generateAccountNumber();

            // Crear objeto de la cuenta
            const newAccount = {
                userId: currentUser.id,
                number: accountNumber,
                type: selectedType,
                balance: 0,
                status: "active",
                createdAt: new Date().toISOString()
            };

            // Guardar en db.json
            const createdAccount = await createAccount(newAccount);

            // Volver a consultar todas las cuentas
            await loadAccounts();

            // Limpiar formulario
            form.reset();

            // Mostrar comprobante
            await Swal.fire({
                icon: "success",
                title: "¡Cuenta abierta exitosamente!",

                html: `
                    <div class="text-left space-y-3">

                        <p>Tu nueva cuenta fue creada correctamente.</p>

                        <div class="bg-gray-100 rounded-lg p-4">

                            <p class="text-sm text-gray-500">
                                Tipo de cuenta
                            </p>

                            <p class="font-semibold">
                                ${getAccountType(createdAccount.type)}
                            </p>

                            <p class="text-sm text-gray-500 mt-3">
                                Número de cuenta
                            </p>

                            <p class="font-bold text-lg text-[#075087]">
                                ${createdAccount.number}
                            </p>

                            <p class="text-sm text-gray-500 mt-3">
                                Saldo inicial
                            </p>

                            <p class="font-bold">
                                ${formatCurrency(createdAccount.balance)}
                            </p>

                            <p class="text-sm text-gray-500 mt-3">
                                Estado
                            </p>

                            <p class="font-semibold text-green-600">
                                Activa
                            </p>

                        </div>
                    </div>
                `,

                confirmButtonText: "Aceptar",
                confirmButtonColor: "#075087"
            });

        } catch (error) {

            console.error("Error al abrir la cuenta:", error);

            Swal.fire({
                icon: "error",
                title: "No se pudo abrir la cuenta",
                text: "Ocurrió un error al crear tu cuenta. Inténtalo nuevamente."
            });

        } finally {

            openButton.disabled = false;
            openButton.textContent = "+ Abrir cuenta";

        }

    });

}

