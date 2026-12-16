import { getUserByEmail } from "./api.js";

// Reglas de validación del perfil, iguales a las del registro (BDC-15 y BDC-16)

export const EDAD_MINIMA = 18;

export function fechaMaximaPermitida() {
    return new Date().toISOString().split("T")[0];
}

export function normalizarCorreo(correo) {
    return correo.trim().toLowerCase();
}

export function camposCompletos(datos) {
    return Object.values(datos).every((valor) => String(valor).trim() !== "");
}

export function fechaNacimientoValida(fecha) {
    return Boolean(fecha) && new Date(fecha + "T00:00:00") <= new Date(new Date().toDateString());
}

export function calcularEdad(fecha) {
    const nacimiento = new Date(fecha + "T00:00:00");
    const hoy = new Date();

    let edad = hoy.getFullYear() - nacimiento.getFullYear();

    const mes = hoy.getMonth() - nacimiento.getMonth();

    if (mes < 0 || (mes === 0 && hoy.getDate() < nacimiento.getDate())) {
        edad--;
    }

    return edad;
}

export function esMayorDeEdad(fecha) {
    return calcularEdad(fecha) >= EDAD_MINIMA;
}

// El correo está disponible si no lo usa otro usuario distinto al actual
export async function correoDisponible(correo, idUsuario) {
    const usuarios = await getUserByEmail(correo);

    return !usuarios.some((usuario) => String(usuario.id) !== String(idUsuario));
}
