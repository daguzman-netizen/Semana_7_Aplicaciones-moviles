import * as SecureStore from 'expo-secure-store';

const CLAVE_TOKEN = 'ecoreporte_token';

/** Guarda el token de sesión de forma segura en el dispositivo. */
export async function guardarTokenSesion(token: string): Promise<void> {
  await SecureStore.setItemAsync(CLAVE_TOKEN, token);
}

/** Obtiene el token de sesión almacenado o null si no existe o falla la lectura. */
export async function obtenerTokenSesion(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(CLAVE_TOKEN);
  } catch {
    return null;
  }
}

/** Elimina el token de sesión almacenado en el dispositivo. */
export async function borrarTokenSesion(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(CLAVE_TOKEN);
  } catch {
    // Evita que un fallo de borrado interrumpa el flujo de cierre o limpieza
  }
}