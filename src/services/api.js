// FLUJO API: Encapsula fetch (GET/POST/PATCH) hacia /users, /accounts y /transactions en json-server.

import { API_URL } from "./config.js";

async function request(endpoint, options = {}) {
  try {
    const res = await fetch(`${API_URL}${endpoint}`, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
    if (!res.ok) throw new Error(`Error HTTP: ${res.status}`);
    return await res.json();
  } catch (error) {
    console.error("Error en API:", error);
    throw error;
  }
}

export const getUserById = (id) => request(`/users/${id}`);
export const getUsers = () => request("/users");
export const getUserByEmail = (email) => request(`/users?email=${encodeURIComponent(email)}`);
export const getUserByDocument = (document) => request(`/users?document=${document}`);
export const createUser = (user) => request("/users", { method: "POST", body: JSON.stringify(user) });
export const updateUser = (id, data) => request(`/users/${id}`, { method: "PATCH", body: JSON.stringify(data) });

export const getAccountsByUser = (userId) => request(`/accounts?userId=${userId}`);
export const getAccountByNumber = (number) => request(`/accounts?number=${number}`);
export const createAccount = (account) => request("/accounts", { method: "POST", body: JSON.stringify(account) });
export const updateAccount = (id, data) => request(`/accounts/${id}`, { method: "PATCH", body: JSON.stringify(data) });

export const getTransactions = () => request("/transactions");
export const getTransactionsByAccount = (accountId) => request(`/transactions?accountId=${accountId}`);
export const createTransaction = (tx) => request("/transactions", { method: "POST", body: JSON.stringify(tx) });