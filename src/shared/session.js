// FLUJO SESION: [1] Lee user en storage -> [2] Si no existe redirige a ../index.html -> [3] Logout pide SweetAlert2, limpia storage y redirige.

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
    window.location.replace("../index.html");
}

const logoutButton = document.getElementById("logout-button");

if (logoutButton) {
    logoutButton.addEventListener("click", async function () {
        const confirmation = await Swal.fire({
            icon: "warning",
            title: "¿Quieres cerrar sesión?",
            text: "Tendrás que volver a iniciar sesión para entrar.",
            showCancelButton: true,
            confirmButtonText: "Sí, cerrar sesión",
            cancelButtonText: "Seguir aquí",
            confirmButtonColor: "#001391",
            reverseButtons: true,
        });

        if (!confirmation.isConfirmed) {
            return;
        }

        localStorage.removeItem("user");
        sessionStorage.removeItem("user");
        window.location.replace("../index.html");
    });
}
