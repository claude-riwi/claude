import {
    getAccountsByUser,
    getAccountByNumber,
    updateAccount,
    createTransaction
} from "./api.js";

// =============================================
// ELEMENTOS DE LOS FORMULARIOS
// =============================================

// Transferencias a terceros
const thirdPartyForm = document.getElementById("third-party-form");
const thirdPartySource = document.getElementById("third-party-source");
const thirdPartyNumber = document.getElementById("third-party-number");
const thirdPartyAmount = document.getElementById("third-party-amount");
const thirdPartyButton = document.getElementById("third-party-button");

// Transferencias entre cuentas propias
const transferForm = document.getElementById("transfer-form");
const sourceSelect = document.getElementById("source-account");
const targetSelect = document.getElementById("target-account");
const amountInput = document.getElementById("transfer-amount");
const transferButton = document.getElementById("transfer-button");

// Depósitos
const depositForm = document.getElementById("deposit-form");
const depositAccountSelect = document.getElementById("deposit-account");
const depositAmountInput = document.getElementById("deposit-amount");
const depositDescriptionInput = document.getElementById("deposit-description");
const depositButton = document.getElementById("deposit-button");

// Retiros
const withdrawalForm = document.getElementById("withdrawal-form");
const withdrawalAccountSelect = document.getElementById("withdrawal-account");
const withdrawalAmountInput = document.getElementById("withdrawal-amount");
const withdrawalDescriptionInput = document.getElementById("withdrawal-description");
const withdrawalButton = document.getElementById("withdrawal-button");

// Selector de operaciones
const transferTypeSelect = document.getElementById("transfer-type");
const ownTransferSection = document.getElementById("own-transfer-section");
const thirdPartySection = document.getElementById("third-party-section");
const depositSection = document.getElementById("deposit-section");
const withdrawalSection = document.getElementById("withdrawal-section");

// ============================================
// GENERAR NÚMERO DE COMPROBANTE
// ============================================

function generateReceiptNumber() {
    const timestamp = Date.now();
    const randomNumber = Math.floor(Math.random() * 1000)
        .toString()
        .padStart(3, "0");

    return `TRX-${timestamp}-${randomNumber}`;
}

// Generar referencias para depósitos y retiros
function generateReference(prefix = "DEP") {
    const timestamp = Date.now().toString(36).toUpperCase();
    const randomPart = Math.random().toString(36).substring(2, 6).toUpperCase();

    return `BDC-${prefix}-${timestamp}-${randomPart}`;
}

// Evitar insertar descripciones como HTML
function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}

// ============================================
// OBTENER EL USUARIO QUE INICIÓ SESIÓN
// ============================================

const storedUser =
    localStorage.getItem("user") ||
    sessionStorage.getItem("user");

const currentUser = storedUser
    ? JSON.parse(storedUser)
    : null;

let userAccounts = [];

// ============================================
// FORMATO DE DINERO
// ============================================

function formatCurrency(value) {
    return new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 0
    }).format(value);
}

// ============================================
// CAMBIAR EL TIPO DE OPERACIÓN
// ============================================

transferTypeSelect.addEventListener("change", () => {
    const selectedType = transferTypeSelect.value;

    ownTransferSection.classList.toggle("hidden", selectedType !== "own");
    thirdPartySection.classList.toggle("hidden", selectedType !== "third-party");
    depositSection.classList.toggle("hidden", selectedType !== "deposit");
    withdrawalSection.classList.toggle("hidden", selectedType !== "withdrawal");
});

// ============================================
// CARGAR LAS CUENTAS DEL USUARIO
// ============================================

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

        thirdPartySource.innerHTML =
            '<option value="">Selecciona tu cuenta</option>';

        depositAccountSelect.innerHTML =
            '<option value="">Selecciona una cuenta activa</option>';

        withdrawalAccountSelect.innerHTML =
            '<option value="">Selecciona una cuenta activa</option>';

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

            const thirdPartyOption = document.createElement("option");
            thirdPartyOption.value = account.id;
            thirdPartyOption.textContent = optionText;

            const depositOption = document.createElement("option");
            depositOption.value = account.id;
            depositOption.textContent = optionText;

            const withdrawalOption = document.createElement("option");
            withdrawalOption.value = account.id;
            withdrawalOption.textContent = optionText;

            thirdPartySource.appendChild(thirdPartyOption);
            sourceSelect.appendChild(sourceOption);
            targetSelect.appendChild(targetOption);
            depositAccountSelect.appendChild(depositOption);
            withdrawalAccountSelect.appendChild(withdrawalOption);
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

// ============================================
// TRANSFERENCIA ENTRE CUENTAS PROPIAS
// ============================================

transferForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    try {
        const sourceId = sourceSelect.value;
        const targetId = targetSelect.value;
        const amount = Number(amountInput.value);

        if (!sourceId || !targetId) {
            throw new Error("Debes seleccionar las dos cuentas.");
        }

        if (sourceId === targetId) {
            throw new Error(
                "La cuenta de origen y destino deben ser diferentes."
            );
        }

        if (!Number.isSafeInteger(amount) || amount <= 0) {
            throw new Error("Ingresa un monto válido mayor que cero.");
        }

        const sourceAccount = userAccounts.find(
            (account) => String(account.id) === sourceId
        );

        const targetAccount = userAccounts.find(
            (account) => String(account.id) === targetId
        );

        if (!sourceAccount || !targetAccount) {
            throw new Error("No se encontraron las cuentas seleccionadas.");
        }

        if (
            sourceAccount.status !== "active" ||
            targetAccount.status !== "active"
        ) {
            throw new Error("No puedes transferir usando cuentas bloqueadas.");
        }

        if (Number(sourceAccount.balance) < amount) {
            throw new Error(
                "No tienes saldo suficiente en la cuenta de origen."
            );
        }

        const sourceBalance = Number(sourceAccount.balance) - amount;
        const targetBalance = Number(targetAccount.balance) + amount;

        const confirmation = await Swal.fire({
            icon: "question",
            title: "¿Confirmar transferencia?",
            html: `
                <div class="text-left">
                    <p>Vas a transferir:</p>
                    <h3 class="text-xl font-bold text-[#072146] my-2">
                        ${formatCurrency(amount)}
                    </h3>
                    <p>
                        <strong>Desde:</strong>
                        ****${String(sourceAccount.number).slice(-4)}
                    </p>
                    <p>
                        <strong>Hacia:</strong>
                        ****${String(targetAccount.number).slice(-4)}
                    </p>
                </div>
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
        const receiptNumber = generateReceiptNumber();

        await Promise.all([
            updateAccount(sourceAccount.id, {
                balance: sourceBalance
            }),
            updateAccount(targetAccount.id, {
                balance: targetBalance
            })
        ]);

        await createTransaction({
            accountId: sourceAccount.id,
            type: "transfer_out",
            amount: amount,
            description: "Transferencia entre cuentas propias",
            targetAccount: String(targetAccount.number),
            balanceAfter: sourceBalance,
            date: transactionDate,
            receiptNumber: receiptNumber,
            status: "Exitosa"
        });

        await createTransaction({
            accountId: targetAccount.id,
            type: "transfer_in",
            amount: amount,
            description: "Transferencia entre cuentas propias",
            targetAccount: String(sourceAccount.number),
            balanceAfter: targetBalance,
            date: transactionDate,
            receiptNumber: receiptNumber,
            status: "Exitosa"
        });

        await loadAccounts();
        transferForm.reset();

        await Swal.fire({
            icon: "success",
            title: "¡Transferencia exitosa!",
            html: `
                <div class="text-left space-y-2">
                    <p>
                        Se transfirieron
                        <strong>${formatCurrency(amount)}</strong>
                        correctamente.
                    </p>
                    <p>
                        <strong>Cuenta destino:</strong>
                        ****${String(targetAccount.number).slice(-4)}
                    </p>
                    <p>
                        <strong>Comprobante:</strong>
                        ${receiptNumber}
                    </p>
                    <p><strong>Estado:</strong> Exitosa</p>
                </div>
            `,
            confirmButtonText: "Aceptar",
            confirmButtonColor: "#155EEF"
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

// ============================================
// TRANSFERENCIA A TERCEROS
// ============================================

thirdPartyForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    try {
        const sourceId = thirdPartySource.value;
        const accountNumber = thirdPartyNumber.value.trim();
        const amount = Number(thirdPartyAmount.value);

        if (!sourceId || !accountNumber || !amount) {
            throw new Error("Debes completar todos los campos.");
        }

        if (!/^\d{10}$/.test(accountNumber)) {
            throw new Error("El número de cuenta debe tener 10 dígitos.");
        }

        if (!Number.isSafeInteger(amount) || amount <= 0) {
            throw new Error("El monto debe ser un número entero mayor que cero.");
        }

        const sourceAccount = userAccounts.find(
            (account) => String(account.id) === sourceId
        );

        if (!sourceAccount) {
            throw new Error("No se encontró la cuenta de origen.");
        }

        if (sourceAccount.status !== "active") {
            throw new Error("Tu cuenta de origen está bloqueada.");
        }

        const accountsFound = await getAccountByNumber(accountNumber);

        const targetAccount = Array.isArray(accountsFound)
            ? accountsFound[0]
            : accountsFound;

        if (!targetAccount) {
            throw new Error("No existe una cuenta con ese número.");
        }

        if (String(sourceAccount.id) === String(targetAccount.id)) {
            throw new Error("No puedes transferir a la misma cuenta de origen.");
        }

        if (String(targetAccount.userId) === String(currentUser.id)) {
            throw new Error(
                "Esta cuenta también te pertenece. Utiliza la transferencia entre tus propias cuentas."
            );
        }

        if (targetAccount.status !== "active") {
            throw new Error("La cuenta del destinatario está bloqueada.");
        }

        if (Number(sourceAccount.balance) < amount) {
            throw new Error(
                "No tienes saldo suficiente para esta transferencia."
            );
        }

        const sourceBalance = Number(sourceAccount.balance) - amount;
        const targetBalance = Number(targetAccount.balance) + amount;

        const confirmation = await Swal.fire({
            icon: "question",
            title: "Confirmar transferencia",
            html: `
                <div class="text-left">
                    <p>
                        <strong>Valor:</strong>
                        ${formatCurrency(amount)}
                    </p>
                    <p>
                        <strong>Cuenta origen:</strong>
                        ****${String(sourceAccount.number).slice(-4)}
                    </p>
                    <p>
                        <strong>Cuenta destino:</strong>
                        ****${String(targetAccount.number).slice(-4)}
                    </p>
                </div>
                <p class="mt-3">
                    ¿Deseas continuar con esta operación?
                </p>
            `,
            showCancelButton: true,
            confirmButtonText: "Sí, enviar dinero",
            cancelButtonText: "Cancelar",
            confirmButtonColor: "#075087",
            reverseButtons: true
        });

        if (!confirmation.isConfirmed) {
            return;
        }

        thirdPartyButton.disabled = true;
        thirdPartyButton.textContent = "Procesando...";

        const transactionDate = new Date().toISOString();
        const receiptNumber = generateReceiptNumber();

        await Promise.all([
            updateAccount(sourceAccount.id, {
                balance: sourceBalance
            }),
            updateAccount(targetAccount.id, {
                balance: targetBalance
            })
        ]);

        await createTransaction({
            accountId: sourceAccount.id,
            type: "transfer_out",
            amount: amount,
            description: "Transferencia a terceros",
            targetAccount: String(targetAccount.number),
            balanceAfter: sourceBalance,
            date: transactionDate,
            receiptNumber: receiptNumber,
            status: "Exitosa"
        });

        await createTransaction({
            accountId: targetAccount.id,
            type: "transfer_in",
            amount: amount,
            description: "Transferencia recibida",
            targetAccount: String(sourceAccount.number),
            balanceAfter: targetBalance,
            date: transactionDate,
            receiptNumber: receiptNumber,
            status: "Exitosa"
        });

        await loadAccounts();
        thirdPartyForm.reset();

        await Swal.fire({
            icon: "success",
            title: "¡Transferencia realizada!",
            html: `
                <div class="text-left space-y-2">
                    <p><strong>Comprobante:</strong> ${receiptNumber}</p>
                    <p>
                        <strong>Fecha:</strong>
                        ${new Date(transactionDate).toLocaleString("es-CO")}
                    </p>
                    <p>
                        <strong>Valor enviado:</strong>
                        ${formatCurrency(amount)}
                    </p>
                    <p>
                        <strong>Cuenta origen:</strong>
                        ****${String(sourceAccount.number).slice(-4)}
                    </p>
                    <p>
                        <strong>Cuenta destino:</strong>
                        ****${String(targetAccount.number).slice(-4)}
                    </p>
                    <p><strong>Estado:</strong> Exitosa</p>
                </div>
            `,
            confirmButtonText: "Aceptar",
            confirmButtonColor: "#075087"
        });

    } catch (error) {
        console.error("Error en la transferencia a terceros:", error);

        await Swal.fire({
            icon: "error",
            title: "No se pudo realizar la transferencia",
            text: error.message
        });

    } finally {
        thirdPartyButton.disabled = false;
        thirdPartyButton.textContent = "Enviar dinero";
    }
});

// ============================================
// REALIZAR DEPÓSITOS
// ============================================

depositForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    try {
        const targetId = depositAccountSelect.value;
        const rawAmount = Number(depositAmountInput.value);
        const description =
            depositDescriptionInput.value.trim() || "Depósito a cuenta propia";

        if (!targetId) {
            throw new Error("Debes seleccionar una cuenta de destino.");
        }

        if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
            throw new Error("Ingresa un monto numérico mayor que cero.");
        }

        const amount = Math.round(rawAmount * 100) / 100;

        const targetAccount = userAccounts.find(
            (account) => String(account.id) === targetId
        );

        if (!targetAccount || String(targetAccount.userId) !== String(currentUser.id)) {
            throw new Error("No se encontró la cuenta seleccionada.");
        }

        if (targetAccount.status !== "active") {
            throw new Error("No puedes depositar en una cuenta bloqueada o inactiva.");
        }

        const previousBalance = Number(targetAccount.balance);
        const newBalance = Math.round((previousBalance + amount) * 100) / 100;
        const maskedAccount = `****${String(targetAccount.number).slice(-4)}`;

        const confirmation = await Swal.fire({
            icon: "question",
            title: "Confirmar depósito",
            html: `
                <div class="text-left space-y-1">
                    <p><strong>Cuenta destino:</strong> ${maskedAccount}</p>
                    <p><strong>Valor a depositar:</strong> ${formatCurrency(amount)}</p>
                    <p><strong>Saldo actual:</strong> ${formatCurrency(previousBalance)}</p>
                    <p><strong>Nuevo saldo:</strong> ${formatCurrency(newBalance)}</p>
                    <p><strong>Descripción:</strong> ${escapeHtml(description)}</p>
                </div>
                <p class="mt-3">¿Deseas confirmar este depósito?</p>
            `,
            showCancelButton: true,
            confirmButtonText: "Sí, depositar",
            cancelButtonText: "Cancelar",
            confirmButtonColor: "#004481",
            reverseButtons: true
        });

        if (!confirmation.isConfirmed) {
            return;
        }

        depositButton.disabled = true;
        depositButton.textContent = "Procesando...";

        const transactionDate = new Date().toISOString();
        const reference = generateReference("DEP");

        await updateAccount(targetAccount.id, {
            balance: newBalance
        });

        try {
            await createTransaction({
                accountId: targetAccount.id,
                type: "deposit",
                amount: amount,
                description: description,
                targetAccount: String(targetAccount.number),
                balanceAfter: newBalance,
                date: transactionDate,
                reference: reference
            });
        } catch (transactionError) {
            await updateAccount(targetAccount.id, {
                balance: previousBalance
            });
            throw transactionError;
        }

        await loadAccounts();
        depositForm.reset();

        await Swal.fire({
            icon: "success",
            title: "¡Depósito exitoso!",
            html: `
                <div class="text-left space-y-1">
                    <p><strong>Comprobante de depósito</strong></p>
                    <p><strong>Referencia:</strong> ${reference}</p>
                    <p>
                        <strong>Fecha:</strong>
                        ${new Date(transactionDate).toLocaleString("es-CO")}
                    </p>
                    <p><strong>Cuenta destino:</strong> ${maskedAccount}</p>
                    <p><strong>Valor depositado:</strong> ${formatCurrency(amount)}</p>
                    <p><strong>Nuevo saldo:</strong> ${formatCurrency(newBalance)}</p>
                    <p><strong>Descripción:</strong> ${escapeHtml(description)}</p>
                    <p><strong>Estado:</strong> Exitosa</p>
                </div>
            `,
            confirmButtonText: "Aceptar",
            confirmButtonColor: "#004481"
        });

    } catch (error) {
        console.error("Error en el depósito:", error);

        await Swal.fire({
            icon: "error",
            title: "No se pudo realizar el depósito",
            text: error.message
        });

    } finally {
        depositButton.disabled = false;
        depositButton.textContent = "Depositar dinero";
    }
});

// ============================================
// REALIZAR RETIROS
// ============================================

withdrawalForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    try {
        const sourceId = withdrawalAccountSelect.value;
        const rawAmount = Number(withdrawalAmountInput.value);
        const description =
            withdrawalDescriptionInput.value.trim() || "Retiro de dinero";

        if (!sourceId) {
            throw new Error("Debes seleccionar una cuenta de origen.");
        }

        if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
            throw new Error("Ingresa un monto numérico mayor que cero.");
        }

        const amount = Math.round(rawAmount * 100) / 100;

        const sourceAccount = userAccounts.find(
            (account) => String(account.id) === sourceId
        );

        if (!sourceAccount || String(sourceAccount.userId) !== String(currentUser.id)) {
            throw new Error("No se encontró la cuenta seleccionada.");
        }

        if (sourceAccount.status !== "active") {
            throw new Error("No puedes retirar de una cuenta bloqueada o inactiva.");
        }

        const previousBalance = Number(sourceAccount.balance);

        if (amount > previousBalance) {
            throw new Error("No tienes fondos suficientes en la cuenta seleccionada.");
        }

        const newBalance = Math.round((previousBalance - amount) * 100) / 100;
        const maskedAccount = `****${String(sourceAccount.number).slice(-4)}`;

        const confirmation = await Swal.fire({
            icon: "question",
            title: "Confirmar retiro",
            html: `
                <div class="text-left space-y-1">
                    <p><strong>Cuenta origen:</strong> ${maskedAccount}</p>
                    <p><strong>Valor a retirar:</strong> ${formatCurrency(amount)}</p>
                    <p><strong>Saldo actual:</strong> ${formatCurrency(previousBalance)}</p>
                    <p><strong>Nuevo saldo:</strong> ${formatCurrency(newBalance)}</p>
                    <p><strong>Descripción:</strong> ${escapeHtml(description)}</p>
                </div>
                <p class="mt-3">¿Deseas confirmar este retiro?</p>
            `,
            showCancelButton: true,
            confirmButtonText: "Sí, retirar",
            cancelButtonText: "Cancelar",
            confirmButtonColor: "#072146",
            reverseButtons: true
        });

        if (!confirmation.isConfirmed) {
            return;
        }

        withdrawalButton.disabled = true;
        withdrawalButton.textContent = "Procesando...";

        const transactionDate = new Date().toISOString();
        const reference = generateReference("RET");

        await updateAccount(sourceAccount.id, {
            balance: newBalance
        });

        try {
            await createTransaction({
                accountId: sourceAccount.id,
                type: "withdrawal",
                amount: amount,
                description: description,
                targetAccount: String(sourceAccount.number),
                balanceAfter: newBalance,
                date: transactionDate,
                reference: reference
            });
        } catch (transactionError) {
            await updateAccount(sourceAccount.id, {
                balance: previousBalance
            });
            throw transactionError;
        }

        await loadAccounts();
        withdrawalForm.reset();

        await Swal.fire({
            icon: "success",
            title: "¡Retiro exitoso!",
            html: `
                <div class="text-left space-y-1">
                    <p><strong>Comprobante de retiro</strong></p>
                    <p><strong>Referencia:</strong> ${reference}</p>
                    <p>
                        <strong>Fecha:</strong>
                        ${new Date(transactionDate).toLocaleString("es-CO")}
                    </p>
                    <p><strong>Cuenta origen:</strong> ${maskedAccount}</p>
                    <p><strong>Valor retirado:</strong> ${formatCurrency(amount)}</p>
                    <p><strong>Nuevo saldo:</strong> ${formatCurrency(newBalance)}</p>
                    <p><strong>Descripción:</strong> ${escapeHtml(description)}</p>
                    <p><strong>Estado:</strong> Exitosa</p>
                </div>
            `,
            confirmButtonText: "Aceptar",
            confirmButtonColor: "#072146"
        });

    } catch (error) {
        console.error("Error en el retiro:", error);

        await Swal.fire({
            icon: "error",
            title: "No se pudo realizar el retiro",
            text: error.message
        });

    } finally {
        withdrawalButton.disabled = false;
        withdrawalButton.textContent = "Retirar dinero";
    }
});

// ============================================
// CARGAR LAS CUENTAS AL ENTRAR A LA PÁGINA
// ============================================

loadAccounts();
