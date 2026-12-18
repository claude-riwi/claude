// FLUJO TEMA: [1] Lee bdc-theme en localStorage (dark por defecto) -> [2] Alterna clase .dark en <html> al pulsar #theme-toggle.

const THEME_KEY = "bdc-theme";

export function applyTheme(theme) {
    const isDark = theme === "dark";
    document.documentElement.classList.toggle("dark", isDark);
    localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
}

export function initTheme() {
    const savedTheme = localStorage.getItem(THEME_KEY);
    applyTheme(savedTheme || "dark");

    const toggleButton = document.getElementById("theme-toggle");
    if (!toggleButton || toggleButton.dataset.themeBound === "true") {
        return;
    }

    toggleButton.dataset.themeBound = "true";
    toggleButton.addEventListener("click", () => {
        const nextTheme = document.documentElement.classList.contains("dark")
            ? "light"
            : "dark";
        applyTheme(nextTheme);
    });
}

initTheme();