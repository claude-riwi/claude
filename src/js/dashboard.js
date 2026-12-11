
import { getAccountsByUser, getTransactions } from "./api.js";

// Obtener el usuario que inició sesión
const storedUser = JSON.parse(
  localStorage.getItem("user") ||
  sessionStorage.getItem("user") ||
  "null"
);

// Si no hay usuario, regresar al login
if (!storedUser || !storedUser.id) {
  window.location.replace("../../index.html");
}

// Identificar al usuario actual
const currentUserId = storedUser.id;

// Variables para almacenar los datos
let userAccounts = [];
let allTransactions = [];
let selectedAccountId = null;

// Formatear valores como pesos colombianos
const formatCurrency = (amount) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(amount);

// Formatear fechas
const formatDate = (isoString) =>
  new Date(isoString).toLocaleDateString("es-CO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

// Ocultar los números de cuenta
const maskAccountNumber = (number) =>
  `****${String(number).slice(-4)}`;

// Obtener el nombre del tipo de cuenta
function getAccountType(type) {
  return type === "savings"
    ? "Cuenta de Ahorros"
    : "Cuenta Corriente";
}

// Mostrar las cuentas del usuario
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
    const isSelected = Number(acc.id) === Number(selectedAccountId);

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

// Mostrar el detalle de la cuenta seleccionada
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

  detailSection.classList.remove("hidden");
}

// Mostrar los movimientos de una cuenta específica
function renderAccountTransactions(account) {
  const container = document.getElementById("recent-transactions-container");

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

  container.innerHTML = accountTransactions.map((tx) => {
    const isIncome =
      tx.type === "deposit" || tx.type === "transfer_in";

    const amountColor = isIncome
      ? "text-emerald-600"
      : "text-red-600";

    const sign = isIncome ? "+" : "-";

    return `
      <div class="p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-gray-50 transition">

        <div class="space-y-0.5">
          <p class="text-sm font-semibold text-[#121212]">
            ${tx.description}
          </p>

          <p class="text-xs text-gray-500">
            ${typeLabels[tx.type] || tx.type}
            · ${maskAccountNumber(account.number)}
            · ${formatDate(tx.date)}
          </p>
        </div>

        <p class="text-sm sm:text-base font-bold ${amountColor}">
          ${sign}${formatCurrency(tx.amount)}
        </p>

      </div>
    `;
  }).join("");
}

// Seleccionar una cuenta y actualizar su información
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

// Cargar la información del dashboard
async function initDashboard() {
  try {
    const [accounts, transactions] = await Promise.all([
      getAccountsByUser(currentUserId),
      getTransactions(),
    ]);

    userAccounts = accounts;
    allTransactions = transactions;

    document.getElementById("welcome-heading").textContent =
      `Hola, ${storedUser.name}`;

    // Calcular el saldo total de todas las cuentas
    const totalBalance = accounts.reduce(
      (total, account) => total + Number(account.balance),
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

initDashboard();
