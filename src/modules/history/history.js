// FLUJO HISTORIAL: [1] GET /accounts?userId + GET /transactions -> [2] Filtra por cuenta/tipo/fechas -> [3] Actualiza KPIs y paginacion (10/pag) -> [4] Exporta CSV.

import { getAccountsByUser, getTransactions } from "../../services/api.js";

const storedUser =
    localStorage.getItem("user") || sessionStorage.getItem("user");

const user = storedUser ? JSON.parse(storedUser) : null;

const historyContainer = document.getElementById("history-container");
const totalIncome = document.getElementById("total-income");
const totalExpenses = document.getElementById("total-expenses");
const netBalance = document.getElementById("net-balance");

const filterAccount = document.getElementById("filter-account");
const filterType = document.getElementById("filter-type");
const filterDateFrom = document.getElementById("filter-date-from");
const filterDateTo = document.getElementById("filter-date-to");
const clearFilters = document.getElementById("clear-filters");
const downloadButton = document.getElementById("download-csv");
const pagination = document.getElementById("history-pagination");

let accounts = [];
let userTransactions = [];
let filteredTransactions = [];
let currentPage = 1;

const recordsPerPage = 10;

const formatMoney = (amount) => {
    return new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 0
    }).format(amount);
};

function isIncome(type) {
    return type === "deposit" || type === "transfer_in";
}

function maskAccount(number) {
    return "****" + String(number).slice(-4);
}

function updateSummaryCards() {
    const income = filteredTransactions
        .filter(transaction => isIncome(transaction.type))
        .reduce((total, transaction) => total + Number(transaction.amount), 0);

    const expenses = filteredTransactions
        .filter(transaction => !isIncome(transaction.type))
        .reduce((total, transaction) => total + Number(transaction.amount), 0);

    totalIncome.textContent = formatMoney(income);
    totalExpenses.textContent = formatMoney(expenses);
    netBalance.textContent = formatMoney(income - expenses);
}

function showReceipt(transaction, account) {
    Swal.fire({
        title: "Comprobante de movimiento",
        html: `
            <div style="text-align:left">
                <p><b>Referencia:</b> ${transaction.id}</p>
                <p><b>Fecha:</b> ${new Date(transaction.date).toLocaleString("es-CO")}</p>
                <p><b>Cuenta:</b> ${maskAccount(account.number)}</p>
                <p><b>Tipo:</b> ${transaction.type}</p>
                <p><b>Concepto:</b> ${transaction.description}</p>
                <p><b>Monto:</b> ${formatMoney(transaction.amount)}</p>
            </div>
        `,
        confirmButtonText: "Cerrar",
        confirmButtonColor: "#004481"
    });
}

function applyFilters() {
    const accountValue = filterAccount.value;
    const typeValue = filterType.value;
    const dateFrom = filterDateFrom.value;
    const dateTo = filterDateTo.value;

    filteredTransactions = userTransactions.filter(transaction => {
        const matchesAccount =
            accountValue === "all" ||
            String(transaction.accountId) === accountValue;

        const matchesType =
            typeValue === "all" || transaction.type === typeValue;

        const transactionDate = new Date(transaction.date)
            .toLocaleDateString("en-CA");

        const matchesFrom = !dateFrom || transactionDate >= dateFrom;

        const matchesTo = !dateTo || transactionDate <= dateTo;

        return matchesAccount && matchesType && matchesFrom && matchesTo;
    });

    currentPage = 1;
    updateSummaryCards();
    showTransactions();
    showPagination();
}

function showTransactions() {
    historyContainer.innerHTML = "";

    if (filteredTransactions.length === 0) {
        historyContainer.textContent =
            "No hay movimientos que coincidan con los filtros seleccionados.";
        return;
    }

    const start = (currentPage - 1) * recordsPerPage;
    const pageTransactions = filteredTransactions.slice(
        start,
        start + recordsPerPage
    );

    pageTransactions.forEach(transaction => {
        const account = accounts.find(
            account => String(account.id) === String(transaction.accountId)
        );

        const income = isIncome(transaction.type);
        const movement = document.createElement("div");

        movement.className =
            "rounded-xl border border-gray-200 dark:border-gray-700 p-4 mb-3 cursor-pointer";

        const description = document.createElement("p");
        description.textContent = transaction.description;

        const date = document.createElement("p");
        date.textContent = new Date(transaction.date).toLocaleString("es-CO");

        const accountNumber = document.createElement("p");
        accountNumber.textContent = account ?
            maskAccount(account.number) :
            "Cuenta no disponible";

        const amount = document.createElement("p");
        amount.textContent =
            (income ? "+" : "-") + formatMoney(transaction.amount);

        amount.style.color = income ? "#16a34a" : "#dc2626";

        movement.append(description, date, accountNumber, amount);

        movement.addEventListener("click", () => {
            if (account) showReceipt(transaction, account);
        });

        historyContainer.appendChild(movement);
    });
}

function showPagination() {
    pagination.innerHTML = "";

    const totalPages = Math.ceil(
        filteredTransactions.length / recordsPerPage
    );

    if (totalPages === 0) return;

    const previousButton = document.createElement("button");
    previousButton.textContent = "Anterior";
    previousButton.disabled = currentPage === 1;
    previousButton.className = "rounded-lg px-4 py-2 border mr-3";
    previousButton.addEventListener("click", () => {
        currentPage--;
        showTransactions();
        showPagination();
    });

    const pageText = document.createElement("span");
    pageText.textContent = `Página ${currentPage} de ${totalPages}`;

    const nextButton = document.createElement("button");
    nextButton.textContent = "Siguiente";
    nextButton.disabled = currentPage === totalPages;
    nextButton.className = "rounded-lg px-4 py-2 border ml-3";
    nextButton.addEventListener("click", () => {
        currentPage++;
        showTransactions();
        showPagination();
    });

    pagination.append(previousButton, pageText, nextButton);
}

function downloadCSV() {
    const rows = [
        ["Referencia", "Fecha", "Cuenta", "Tipo", "Concepto", "Monto"]
    ];

    filteredTransactions.forEach(transaction => {
        const account = accounts.find(
            account => String(account.id) === String(transaction.accountId)
        );

        rows.push([
            transaction.id,
            transaction.date,
            account ? maskAccount(account.number) : "No disponible",
            transaction.type,
            transaction.description,
            transaction.amount
        ]);
    });

    const csv = rows.map(row =>
        row.map(value =>
            `"${String(value ?? "").replace(/"/g, '""')}"`
        ).join(";")
    ).join("\r\n");

    const file = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(file);
    const link = document.createElement("a");

    link.href = url;
    link.download = "historial_movimientos.csv";
    link.click();

    URL.revokeObjectURL(url);
}

async function loadHistory() {
    try {
        if (!user || !user.id) {
            window.location.replace("../index.html");
            return;
        }

        accounts = await getAccountsByUser(user.id);
        const transactions = await getTransactions();

        const accountIds = accounts.map(account => String(account.id));

        userTransactions = transactions
            .filter(transaction =>
                accountIds.includes(String(transaction.accountId))
            )
            .sort((a, b) => new Date(b.date) - new Date(a.date));

        accounts.forEach(account => {
            const option = document.createElement("option");
            option.value = String(account.id);
            option.textContent = maskAccount(account.number);
            filterAccount.appendChild(option);
        });

        filterAccount.addEventListener("change", applyFilters);
        filterType.addEventListener("change", applyFilters);
        filterDateFrom.addEventListener("change", applyFilters);
        filterDateTo.addEventListener("change", applyFilters);

        clearFilters.addEventListener("click", () => {
            filterAccount.value = "all";
            filterType.value = "all";
            filterDateFrom.value = "";
            filterDateTo.value = "";
            applyFilters();
        });

        downloadButton.addEventListener("click", downloadCSV);

        applyFilters();

    } catch (error) {
        console.error("Error al cargar el historial:", error);
        historyContainer.textContent = "No se pudo cargar el historial.";
    }
}

loadHistory();