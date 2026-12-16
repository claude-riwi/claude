import { getUserByEmail } from "./api.js";

// Reglas de validación del perfil, iguales a las del registro (BDC-15)

export function normalizarCorreo(correo) {
    return correo.trim().toLowerCase();
}

export function camposCompletos(datos) {
    return Object.values(datos).every((valor) => String(valor).trim() !== "");
}

// El correo está disponible si no lo usa otro usuario distinto al actual
export async function correoDisponible(correo, idUsuario) {
    const usuarios = await getUserByEmail(correo);

    return !usuarios.some((usuario) => String(usuario.id) !== String(idUsuario));
}
