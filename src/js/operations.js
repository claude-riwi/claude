
import {
    getAccountsByUser,
    updateAccount,
    createTransaction
} from "./api.js";

// Elementos del formulario
const transferForm = document.getElementById("transfer-form");
const sourceSelect = document.getElementById("source-account");
const targetSelect = document.getElementById("target-account");
const amountInput = document.getElementById("transfer-amount");
const transferButton = document.getElementById("transfer-button");

// Obtener el usuario que inició sesión
const storedUser =
    localStorage.getItem("user") || sessionStorage.getItem("user");

const currentUser = storedUser ? JSON.parse(storedUser) : null;

// Guardar las cuentas del usuario
let userAccounts = [];

// Formato de dinero colombiano
function formatCurrency(value) {
    return new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 0
    }).format(value);
}

// Mostrar las cuentas en los selectores
async function loadAccounts() {
    try {
        if (!currentUser || !currentUser.id) {
            throw new Error("No se encontró una sesión válida.");
        }

        userAccounts = await getAccountsByUser(currentUser.id);

        sourceSelect.innerHTML =
            '<option value="">Selecciona la cuenta de origen</option>';

        targetSelect.innerHTML =
            '<option value="">Selecciona la cuenta de destino</option>';

        userAccounts.forEach((account) => {
            const optionText =
                `${account.type === "savings" ? "Ahorros" : "Corriente"} - ` +
                `****${String(account.number).slice(-4)} - ` +
                `${formatCurrency(account.balance)} - ` +
                `${account.status === "active" ? "Activa" : "Bloqueada"}`;

            const sourceOption = document.createElement("option");
            sourceOption.value = account.id;
            sourceOption.textContent = optionText;

            const targetOption = document.createElement("option");
            targetOption.value = account.id;
            targetOption.textContent = optionText;

            sourceSelect.appendChild(sourceOption);
            targetSelect.appendChild(targetOption);
        });

    } catch (error) {
        console.error("Error al cargar las cuentas:", error);

        Swal.fire({
            icon: "error",
            title: "Error",
            text: "No se pudieron cargar tus cuentas."
        });
    }
}

// Realizar transferencia
transferForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    try {
        const sourceId = sourceSelect.value;
        const targetId = targetSelect.value;
        const amount = Number(amountInput.value);

        // Validar que se seleccionen las dos cuentas
        if (!sourceId || !targetId) {
            throw new Error("Debes seleccionar las dos cuentas.");
        }

        // Impedir transferir a la misma cuenta
        if (sourceId === targetId) {
            throw new Error("La cuenta de origen y destino deben ser diferentes.");
        }

        // Validar el monto
        if (!Number.isSafeInteger(amount) || amount <= 0) {
            throw new Error("Ingresa un monto válido mayor que cero.");
        }

        // Buscar las cuentas seleccionadas
        const sourceAccount = userAccounts.find(
            (account) => String(account.id) === sourceId
        );

        const targetAccount = userAccounts.find(
            (account) => String(account.id) === targetId
        );

        if (!sourceAccount || !targetAccount) {
            throw new Error("No se encontraron las cuentas seleccionadas.");
        }

        // Impedir operaciones con cuentas bloqueadas
        if (
            sourceAccount.status !== "active" ||
            targetAccount.status !== "active"
        ) {
            throw new Error("No puedes transferir usando cuentas bloqueadas.");
        }

        // Validar saldo suficiente
        if (Number(sourceAccount.balance) < amount) {
            throw new Error("No tienes saldo suficiente en la cuenta de origen.");
        }

        // Calcular los nuevos saldos
        const sourceBalance = Number(sourceAccount.balance) - amount;
        const targetBalance = Number(targetAccount.balance) + amount;

        // Pedir confirmación
        const confirmation = await Swal.fire({
            icon: "question",
            title: "¿Confirmar transferencia?",
            html: `
                <p>Vas a transferir:</p>
                <h3>${formatCurrency(amount)}</h3>
                <p>Desde: ****${String(sourceAccount.number).slice(-4)}</p>
                <p>Hacia: ****${String(targetAccount.number).slice(-4)}</p>
            `,
            showCancelButton: true,
            confirmButtonText: "Sí, transferir",
            cancelButtonText: "Cancelar",
            confirmButtonColor: "#155EEF",
            reverseButtons: true
        });

        if (!confirmation.isConfirmed) {
            return;
        }

        transferButton.disabled = true;
        transferButton.textContent = "Procesando...";

        const transactionDate = new Date().toISOString();

        // Actualizar el saldo de ambas cuentas
        await Promise.all([
            updateAccount(sourceAccount.id, {
                balance: sourceBalance
            }),
            updateAccount(targetAccount.id, {
                balance: targetBalance
            })
        ]);

        // Registrar el egreso
        await createTransaction({
            accountId: sourceAccount.id,
            type: "transfer_out",
            amount: amount,
            description: "Transferencia entre cuentas propias",
            targetAccount: String(targetAccount.number),
            balanceAfter: sourceBalance,
            date: transactionDate
        });

        // Registrar el ingreso
        await createTransaction({
            accountId: targetAccount.id,
            type: "transfer_in",
            amount: amount,
            description: "Transferencia entre cuentas propias",
            targetAccount: String(sourceAccount.number),
            balanceAfter: targetBalance,
            date: transactionDate
        });

        // Actualizar las cuentas mostradas
        await loadAccounts();

        // Limpiar el formulario
        transferForm.reset();

        await Swal.fire({
            icon: "success",
            title: "¡Transferencia exitosa!",
            html: `
                <p>Se transfirieron ${formatCurrency(amount)} correctamente.</p>
                <p>Destino: ****${String(targetAccount.number).slice(-4)}</p>
            `
        });

    } catch (error) {
        console.error("Error en la transferencia:", error);

        Swal.fire({
            icon: "error",
            title: "No se pudo realizar la transferencia",
            text: error.message
        });

    } finally {
        transferButton.disabled = false;
        transferButton.textContent = "Continuar transferencia";
    }
});

// Cargar las cuentas al entrar a la página
loadAccounts();
