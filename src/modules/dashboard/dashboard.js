// FLUJO DASHBOARD: [1] GET /accounts?userId -> [2] Calcula saldo consolidado -> [3] Seleccion de cuenta carga detalle y ultimos movimientos (GET /transactions) -> [4] Bloqueo/desbloqueo (PATCH /accounts/:id).

import { getAccountsByUser, getTransactions, updateAccount } from "../../services/api.js";

// ==========================================
// OBTENER EL USUARIO QUE INICIÓ SESIÓN
// ==========================================

const storedUser = JSON.parse(
  localStorage.getItem("user") ||
  sessionStorage.getItem("user") ||
  "null"
);

// Si no hay usuario, regresar al login
if (!storedUser || !storedUser.id) {
  window.location.replace("../index.html");
}

// Identificar al usuario actual
const currentUserId = storedUser.id;

// ============================================
// VARIABLES GLOBALES
// ============================================

let userAccounts = [];
let allTransactions = [];
let selectedAccountId = null;

const toggleButton = document.getElementById("toggle-account-status");

// ============================================
// FUNCIONES DE FORMATO
// ============================================

// Formatear valores como pesos colombianos
const formatCurrency = (amount) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

// Formatear fechas
const formatDate = (isoString) =>
  new Date(isoString).toLocaleDateString("es-CO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

// Formatear fecha y hora del comprobante
function formatDateTime(isoString) {
  const date = new Date(isoString);

  return {
    date: date.toLocaleDateString("es-CO", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }),

    time: date.toLocaleTimeString("es-CO", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }),
  };
}

// Ocultar los números de cuenta
const maskAccountNumber = (number) =>
  `****${String(number).slice(-4)}`;

// Evitar que los datos insertados en HTML interpreten etiquetas
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    const characters = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };

    return characters[character];
  });
}

// Obtener el nombre del tipo de cuenta
function getAccountType(type) {
  return type === "savings"
    ? "Cuenta de Ahorros"
    : "Cuenta Corriente";
}

// ============================================
// MOSTRAR LAS CUENTAS DEL USUARIO
// ============================================

function renderAccounts(accounts) {
  const container = document.getElementById("accounts-container");

  if (!accounts.length) {
    container.innerHTML = `
      <p class="text-gray-500 text-sm">
        No tienes cuentas registradas.
      </p>
    `;

    document.getElementById("account-detail").classList.add("hidden");

    return;
  }

  container.innerHTML = accounts.map((acc) => {
    const isBlocked = acc.status === "blocked";

    const isSelected =
      Number(acc.id) === Number(selectedAccountId);

    const badgeClass = isBlocked
      ? "bg-red-50 text-red-700 border-red-200"
      : "bg-emerald-50 text-emerald-700 border-emerald-200";

    const statusLabel = isBlocked ? "Bloqueada" : "Activa";

    return `
      <button
        type="button"
        data-account-id="${acc.id}"
        aria-pressed="${isSelected}"
        class="w-full text-left bg-white border-t-4
        ${isBlocked ? "border-red-500" : "border-[#1464A5]"}
        ${isSelected ? "ring-2 ring-[#1464A5] ring-offset-2" : ""}
        rounded-lg shadow-sm p-5 flex flex-col justify-between gap-4
        hover:shadow-md transition animate__animated animate__fadeInUp"
      >

        <div class="flex items-start justify-between gap-2">
          <div>
            <h3 class="font-bold text-[#072146]">
              ${getAccountType(acc.type)}
            </h3>

            <p class="text-xs text-gray-500 font-mono mt-1">
              ${maskAccountNumber(acc.number)}
            </p>
          </div>

          <span class="text-xs font-medium px-2.5 py-0.5 rounded-full border ${badgeClass}">
            ${statusLabel}
          </span>
        </div>

        <div class="pt-2 border-t border-gray-100">
          <p class="text-xs text-gray-500">
            Saldo disponible
          </p>

          <p class="text-xl font-bold text-[#121212] mt-0.5">
            ${formatCurrency(acc.balance)}
          </p>
        </div>

        <p class="text-xs font-semibold text-[#1464A5]">
          ${isSelected ? "Cuenta seleccionada" : "Ver detalle →"}
        </p>

      </button>
    `;
  }).join("");

  // Detectar cuando el usuario selecciona una cuenta
  container.querySelectorAll("[data-account-id]").forEach((button) => {
    button.addEventListener("click", () => {
      const accountId = Number(button.dataset.accountId);

      selectAccount(accountId);
    });
  });
}

// ============================================
// MOSTRAR EL DETALLE DE LA CUENTA
// ============================================

function renderAccountDetail(account) {
  const detailSection = document.getElementById("account-detail");

  const isBlocked = account.status === "blocked";

  document.getElementById("detail-account-type").textContent =
    getAccountType(account.type);

  document.getElementById("detail-account-number").textContent =
    maskAccountNumber(account.number);

  document.getElementById("detail-account-balance").textContent =
    formatCurrency(account.balance);

  const statusElement = document.getElementById("detail-account-status");

  statusElement.textContent = isBlocked ? "Bloqueada" : "Activa";

  statusElement.className = isBlocked
    ? "text-xs font-semibold rounded-full px-3 py-1 bg-red-50 text-red-700 border border-red-200"
    : "text-xs font-semibold rounded-full px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200";

  toggleButton.textContent = isBlocked ? "Desbloquear cuenta" : "Bloquear cuenta";
  toggleButton.disabled = false;

  detailSection.classList.remove("hidden");
}

// ============================================
// MOSTRAR EL COMPROBANTE DE UN MOVIMIENTO
// ============================================

function showTransactionReceipt(tx, account) {
  const dateTime = formatDateTime(tx.date);

  const typeLabels = {
    deposit: "Depósito",
    withdrawal: "Retiro",
    transfer_in: "Transferencia recibida",
    transfer_out: "Transferencia enviada",
  };

  const isTransfer =
    tx.type === "transfer_in" ||
    tx.type === "transfer_out";

  const isIncome =
    tx.type === "deposit" ||
    tx.type === "transfer_in";

  // Identificar cuentas de origen y destino
  let sourceAccount = "No aplica";
  let destinationAccount = "No aplica";

  if (tx.type === "transfer_out") {
    sourceAccount = account.number;
    destinationAccount = tx.targetAccount || "No registrado";
  }

  if (tx.type === "transfer_in") {
    sourceAccount = tx.targetAccount || "No registrado";
    destinationAccount = account.number;
  }

  if (tx.type === "deposit") {
    destinationAccount = account.number;
  }

  if (tx.type === "withdrawal") {
    sourceAccount = account.number;
  }

  // Obtener el número de comprobante
  // Las operaciones nuevas tendrán receiptNumber.
  // Las anteriores usarán su ID como referencia.
  const receiptNumber =
    tx.receiptNumber ||
    `TRX-${String(tx.id).padStart(6, "0")}`;

  // Obtener el estado del movimiento
  const status = tx.status || "Registrada";

  // Construir el comprobante
  Swal.fire({
    title: "Comprobante de movimiento",
    width: 520,
    confirmButtonText: "Cerrar",
    confirmButtonColor: "#004481",

    html: `
      <div class="text-left space-y-4">

        <!-- VALOR Y TIPO DE OPERACIÓN -->

        <div class="text-center border-b border-gray-200 pb-4">

          <p class="text-sm text-gray-500">
            ${escapeHTML(typeLabels[tx.type] || tx.type)}
          </p>

          <p class="text-3xl font-bold ${isIncome ? "text-emerald-600" : "text-[#072146]"} mt-2">
            ${isIncome ? "+" : "-"}${formatCurrency(tx.amount)}
          </p>

          <span class="inline-block mt-2 text-xs font-semibold rounded-full px-3 py-1 bg-emerald-50 text-emerald-700">
            ${escapeHTML(status)}
          </span>

        </div>

        <!-- INFORMACIÓN DEL COMPROBANTE -->

        <div class="space-y-3 text-sm">

          <div class="flex justify-between gap-4">
            <span class="text-gray-500">
              Número de comprobante
            </span>

            <strong class="text-[#072146] text-right break-all">
              ${escapeHTML(receiptNumber)}
            </strong>
          </div>

          <div class="flex justify-between gap-4">
            <span class="text-gray-500">
              Fecha
            </span>

            <strong class="text-right">
              ${escapeHTML(dateTime.date)}
            </strong>
          </div>

          <div class="flex justify-between gap-4">
            <span class="text-gray-500">
              Hora
            </span>

            <strong class="text-right">
              ${escapeHTML(dateTime.time)}
            </strong>
          </div>

          <div class="border-t border-gray-200 pt-3 space-y-3">

            <div class="flex justify-between gap-4">
              <span class="text-gray-500">
                Cuenta de origen
              </span>

              <strong class="text-right font-mono">
                ${escapeHTML(
                  sourceAccount === "No aplica"
                    ? "No aplica"
                    : sourceAccount
                )}
              </strong>
            </div>

            <div class="flex justify-between gap-4">
              <span class="text-gray-500">
                Cuenta de destino
              </span>

              <strong class="text-right font-mono">
                ${escapeHTML(
                  destinationAccount === "No aplica"
                    ? "No aplica"
                    : destinationAccount
                )}
              </strong>
            </div>

          </div>

          <div class="border-t border-gray-200 pt-3">

            <div class="flex justify-between gap-4">
              <span class="text-gray-500">
                Descripción
              </span>

              <strong class="text-right max-w-[60%]">
                ${escapeHTML(
                  tx.description ||
                  typeLabels[tx.type] ||
                  "Movimiento"
                )}
              </strong>
            </div>

          </div>

          ${
            tx.balanceAfter !== undefined
              ? `
                <div class="bg-gray-50 rounded-lg p-3 flex justify-between gap-4">

                  <span class="text-gray-600">
                    Saldo después del movimiento
                  </span>

                  <strong class="text-[#072146] text-right">
                    ${formatCurrency(tx.balanceAfter)}
                  </strong>

                </div>
              `
              : ""
          }

        </div>

        <!-- PIE DEL COMPROBANTE -->

        <p class="text-xs text-gray-400 text-center pt-2">
          Banco Digital Claude · Comprobante informativo
        </p>

      </div>
    `,
  });
}

// ============================================
// MOSTRAR LOS MOVIMIENTOS DE UNA CUENTA
// ============================================

function renderAccountTransactions(account) {
  const container = document.getElementById(
    "recent-transactions-container"
  );

  // Filtrar solamente las transacciones de la cuenta seleccionada
  const accountTransactions = allTransactions
    .filter((tx) => String(tx.accountId) === String(account.id))
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  if (!accountTransactions.length) {
    container.innerHTML = `
      <p class="p-5 text-sm text-gray-500">
        Esta cuenta todavía no tiene movimientos registrados.
      </p>
    `;

    return;
  }

  const typeLabels = {
    deposit: "Depósito",
    withdrawal: "Retiro",
    transfer_in: "Transferencia recibida",
    transfer_out: "Transferencia enviada",
  };

  // Crear las tarjetas de movimientos
  container.innerHTML = accountTransactions.map((tx) => {
    const isIncome =
      tx.type === "deposit" ||
      tx.type === "transfer_in";

    const amountColor = isIncome
      ? "text-emerald-600"
      : "text-red-600";

    const sign = isIncome ? "+" : "-";

    return `
      <button
        type="button"
        data-transaction-id="${escapeHTML(tx.id)}"
        class="w-full text-left p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-blue-50 transition cursor-pointer"
        aria-label="Ver comprobante de ${escapeHTML(typeLabels[tx.type] || tx.type)}"
      >

        <div class="space-y-0.5">

          <p class="text-sm font-semibold text-[#121212]">
            ${escapeHTML(
              tx.description ||
              typeLabels[tx.type] ||
              tx.type
            )}
          </p>

          <p class="text-xs text-gray-500">
            ${escapeHTML(typeLabels[tx.type] || tx.type)}
            · ${maskAccountNumber(account.number)}
            · ${formatDate(tx.date)}
          </p>

          <p class="text-xs text-[#1464A5] font-medium">
            Ver comprobante →
          </p>

        </div>

        <p class="text-sm sm:text-base font-bold ${amountColor}">
          ${sign}${formatCurrency(tx.amount)}
        </p>

      </button>
    `;
  }).join("");

  // Detectar cuando el usuario hace clic en un movimiento
  container.querySelectorAll("[data-transaction-id]").forEach((button) => {
    button.addEventListener("click", () => {

      const transaction = accountTransactions.find(
        (tx) => String(tx.id) === button.dataset.transactionId
      );

      if (transaction) {
        showTransactionReceipt(transaction, account);
      }

    });
  });
}

// ============================================
// SELECCIONAR UNA CUENTA
// ============================================

function selectAccount(accountId) {
  const account = userAccounts.find(
    (acc) => Number(acc.id) === Number(accountId)
  );

  if (!account) return;

  selectedAccountId = account.id;

  renderAccounts(userAccounts);
  renderAccountDetail(account);
  renderAccountTransactions(account);
}

// ============================================
// BLOQUEAR O DESBLOQUEAR LA CUENTA SELECCIONADA
// ============================================

toggleButton.addEventListener("click", async () => {
  const account = userAccounts.find(
    (acc) => Number(acc.id) === Number(selectedAccountId)
  );

  if (!account) return;

  const isBlocked = account.status === "blocked";
  const action = isBlocked ? "desbloquear" : "bloquear";

  const confirmation = await Swal.fire({
    icon: "warning",
    title: `¿Quieres ${action} esta cuenta?`,
    text: `Cuenta terminada en ${String(account.number).slice(-4)}.`,
    showCancelButton: true,
    confirmButtonText: `Sí, ${action}`,
    cancelButtonText: "Cancelar",
    confirmButtonColor: isBlocked ? "#16865c" : "#a4261d",
    reverseButtons: true,
  });

  if (!confirmation.isConfirmed) return;

  toggleButton.disabled = true;

  try {
    const newStatus = isBlocked ? "active" : "blocked";

    await updateAccount(account.id, { status: newStatus });
    account.status = newStatus;

    Swal.fire({
      icon: "success",
      title: isBlocked ? "Cuenta desbloqueada" : "Cuenta bloqueada",
    });
  } catch (error) {
    console.error("No se pudo cambiar el estado de la cuenta:", error);

    Swal.fire({
      icon: "error",
      title: "No se pudo actualizar la cuenta",
      text: "Verifica tu conexión e inténtalo de nuevo.",
    });
  }

  // Mostrar la cuenta con su estado actualizado
  selectAccount(account.id);
});

// ============================================
// CARGAR LA INFORMACIÓN DEL DASHBOARD
// ============================================

async function initDashboard() {
  try {
    const [accounts, transactions] = await Promise.all([
      getAccountsByUser(currentUserId),
      getTransactions(),
    ]);

    userAccounts = accounts;
    allTransactions = transactions;

    // Mostrar el nombre del usuario
    document.getElementById("welcome-heading").textContent =
      `Hola, ${storedUser.name}`;

    // Calcular el saldo total de todas las cuentas
    const totalBalance = accounts.reduce(
      (total, account) =>
        total + Number(account.balance),
      0
    );

    document.getElementById("total-balance").textContent =
      formatCurrency(totalBalance);

    // Seleccionar la primera cuenta automáticamente
    if (userAccounts.length > 0) {
      selectAccount(userAccounts[0].id);
    } else {
      renderAccounts(userAccounts);
    }

  } catch (error) {
    console.error("Error al cargar el dashboard:", error);

    Swal.fire({
      icon: "error",
      title: "Error de conexión",
      text: "No se pudo cargar tu información financiera. Verifica que JSON Server esté activo.",
    });
  }
}

// ============================================
// INICIAR DASHBOARD
// ============================================

initDashboard();
