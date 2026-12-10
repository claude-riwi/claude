function getCurrentUser() {
    const storedUser =
        localStorage.getItem("user") || sessionStorage.getItem("user");

    if (!storedUser) {
        return null;
    }

    try {
        const user = JSON.parse(storedUser);
        return user && user.id ? user : null;
    } catch (error) {
        console.error("No se pudo leer la sesión guardada:", error);
        return null;
    }
}

if (!getCurrentUser()) {
    window.location.replace("../../index.html");
}
