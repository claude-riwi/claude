import { getUserById, getAccountsByUser, getTransactions } from "./api.js";

const storedUser = JSON.parse(localStorage.getItem("user") || sessionStorage.getItem("user"));
const currentUserId = storedUser?.id || 1;

const formatCurrency = (amount) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(amount);

const formatDate = (isoString) =>
  new Date(isoString).toLocaleDateString("es-CO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

const maskAccountNumber = (number) => `****${String(number).slice(-4)}`;

function renderAccounts(accounts) {
  const container = document.getElementById("accounts-container");

  if (!accounts.length) {
    container.innerHTML = `<p class="text-gray-500 text-sm">No tienes cuentas registradas.</p>`;
    return;
  }

  container.innerHTML = accounts
    .map((acc) => {
      const typeLabel = acc.type === "savings" ? "Cuenta de Ahorros" : "Cuenta Corriente";
      const isBlocked = acc.status === "blocked";
      const badgeClass = isBlocked
        ? "bg-red-50 text-red-700 border-red-200"
        : "bg-emerald-50 text-emerald-700 border-emerald-200";
      const statusLabel = isBlocked ? "Bloqueada" : "Activa";

      return `
        <article class="bg-white border-t-4 ${isBlocked ? "border-red-500" : "border-[#1464A5]"} rounded-lg shadow-sm p-5 flex flex-col justify-between gap-4 animate__animated animate__fadeInUp">
          <div class="flex items-start justify-between gap-2">
            <div>
              <h3 class="font-bold text-[#072146]">${typeLabel}</h3>
              <p class="text-xs text-gray-500 font-mono mt-1">${maskAccountNumber(acc.number)}</p>
            </div>
            <span class="text-xs font-medium px-2.5 py-0.5 rounded-full border ${badgeClass}">
              ${statusLabel}
            </span>
          </div>
          <div class="pt-2 border-t border-gray-100">
            <p class="text-xs text-gray-500">Saldo disponible</p>
            <p class="text-xl font-bold text-[#121212] mt-0.5">${formatCurrency(acc.balance)}</p>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderRecentTransactions(transactions, accounts) {
  const container = document.getElementById("recent-transactions-container");
  const accountMap = Object.fromEntries(accounts.map((acc) => [acc.id, acc.number]));
  const userAccountIds = new Set(accounts.map((acc) => acc.id));

  const latestFive = transactions
    .filter((tx) => userAccountIds.has(tx.accountId))
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5);

  if (!latestFive.length) {
    container.innerHTML = `<p class="p-5 text-sm text-gray-500">Aún no registras movimientos en tus cuentas.</p>`;
    return;
  }

  const typeLabels = {
    deposit: "Depósito",
    withdrawal: "Retiro",
    transfer_in: "Transferencia recibida",
    transfer_out: "Transferencia enviada",
  };

  container.innerHTML = latestFive
    .map((tx) => {
      const isIncome = tx.type === "deposit" || tx.type === "transfer_in";
      const amountColor = isIncome ? "text-emerald-600" : "text-red-600";
      const sign = isIncome ? "+" : "-";
      const accNumber = accountMap[tx.accountId] ? maskAccountNumber(accountMap[tx.accountId]) : "";

      return `
        <div class="p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-gray-50 transition">
          <div class="space-y-0.5">
            <p class="text-sm font-semibold text-[#121212]">${tx.description}</p>
            <p class="text-xs text-gray-500">
              ${typeLabels[tx.type] || tx.type} · Cuenta ${accNumber} · ${formatDate(tx.date)}
            </p>
          </div>
          <p class="text-sm sm:text-base font-bold ${amountColor}">
            ${sign}${formatCurrency(tx.amount)}
          </p>
        </div>
      `;
    })
    .join("");
}

async function initDashboard() {
  try {
    const [user, accounts, transactions] = await Promise.all([
      getUserById(currentUserId),
      getAccountsByUser(currentUserId),
      getTransactions(),
    ]);

    document.getElementById("welcome-heading").textContent = `Hola, ${user.name}`;

    const totalBalance = accounts.reduce((acc, item) => acc + Number(item.balance), 0);
    document.getElementById("total-balance").textContent = formatCurrency(totalBalance);

    renderAccounts(accounts);
    renderRecentTransactions(transactions, accounts);
  } catch (error) {
    Swal.fire({
      icon: "error",
      title: "Error de conexión",
      text: "No se pudo cargar tu resumen financiero. Verifica que JSON Server esté activo.",
    });
  }
}

initDashboard();