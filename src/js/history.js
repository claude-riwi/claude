
import { getAccountsByUser, getTransactions } from "./api.js";

const storedUser =
    localStorage.getItem("user") || sessionStorage.getItem("user");

const user = storedUser ? JSON.parse(storedUser) : null;

const historyContainer = document.getElementById("history-container");
const totalIncome = document.getElementById("total-income");
const totalExpenses = document.getElementById("total-expenses");
const netBalance = document.getElementById("net-balance");
const downloadButton = document.getElementById("download-csv");

let userTransactions = [];

const formatMoney = (amount) => {
    return new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 0
    }).format(amount);
};

function getTransactionType(type) {
    return type === "deposit" || type === "transfer_in";
}

function maskAccount(number) {
    return "****" + String(number).slice(-4);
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

function showTransactions(accounts) {
    historyContainer.innerHTML = "";

    if (userTransactions.length === 0) {
        historyContainer.innerHTML = "<p>No tienes movimientos registrados.</p>";
        return;
    }

    userTransactions.forEach(transaction => {
        const account = accounts.find(
            account => String(account.id) === String(transaction.accountId)
        );

        const income = getTransactionType(transaction.type);
        const sign = income ? "+" : "-";
        const color = income ? "#16a34a" : "#dc2626";

        const movement = document.createElement("div");

        movement.className = "rounded-xl border border-gray-200 dark:border-gray-700 p-4 mb-3 cursor-pointer";

        const description = document.createElement("p");
        description.textContent = transaction.description;

        const date = document.createElement("p");
        date.textContent = new Date(transaction.date).toLocaleString("es-CO");

        const accountNumber = document.createElement("p");
        accountNumber.textContent = account
            ? maskAccount(account.number)
            : "Cuenta no disponible";

        const amount = document.createElement("p");
        amount.textContent = sign + formatMoney(transaction.amount);
        amount.style.color = color;

        movement.append(description, date, accountNumber, amount);

        movement.addEventListener("click", () => {
            if (account) {
                showReceipt(transaction, account);
            }
        });

        historyContainer.appendChild(movement);
    });
}

function downloadCSV(accounts) {
    const rows = [
        ["Referencia", "Fecha", "Cuenta", "Tipo", "Concepto", "Monto"]
    ];

    userTransactions.forEach(transaction => {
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
        row.map(value => `"${String(value ?? "").replace(/"/g, '""')}"`).join(",")
    ).join("\n");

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
            window.location.replace("../../index.html");
            return;
        }

        const accounts = await getAccountsByUser(user.id);
        const transactions = await getTransactions();

        const accountIds = accounts.map(account => String(account.id));

        userTransactions = transactions
            .filter(transaction => accountIds.includes(String(transaction.accountId)))
            .sort((a, b) => new Date(b.date) - new Date(a.date));

        const income = userTransactions
            .filter(transaction => getTransactionType(transaction.type))
            .reduce((total, transaction) => total + Number(transaction.amount), 0);

        const expenses = userTransactions
            .filter(transaction => !getTransactionType(transaction.type))
            .reduce((total, transaction) => total + Number(transaction.amount), 0);

        totalIncome.textContent = formatMoney(income);
        totalExpenses.textContent = formatMoney(expenses);
        netBalance.textContent = formatMoney(income - expenses);

        showTransactions(accounts);

        downloadButton.addEventListener("click", () => {
            downloadCSV(accounts);
        });

    } catch (error) {
        console.error("Error al cargar el historial:", error);
        historyContainer.textContent = "No se pudo cargar el historial.";
    }
}

loadHistory();
