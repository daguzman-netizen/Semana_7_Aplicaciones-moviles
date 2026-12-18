import { getRandomBytesAsync } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import type { SQLiteDatabase } from 'expo-sqlite';

import { pbkdf2Async } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';

// Configuración de seguridad
const ITERACIONES = 20_000;
const LONGITUD_HASH = 32;
const LONGITUD_SAL = 16;
const MAX_INTENTOS = 3;
const MINUTOS_BLOQUEO = 15;
const DURACION_SESION = 7 * 24 * 60 * 60 * 1000;

const CLAVE_TOKEN = 'ecoreporte_token';

// Credenciales de prueba locales
export const CREDENCIAL_DEMO = {
  nombre: 'Usuario Prueba',
  correo: 'demo2@ecoreporte.ec',
  password: 'Clave1234',
};

// Credencial de prueba con sesión expirada
export const CREDENCIAL_VENCIDA = {
  nombre: 'Usuario Sesión Vencida',
  correo: 'vencido@ecoreporte.ec',
  password: 'Clave1234',
};

// Datos del registro
export type DatosRegistro = {
  nombre: string;
  correo: string;
  password: string;
};

// Validar registro
export function validarRegistro(datos: DatosRegistro): string | null {
  if (datos.nombre.trim().length < 2) {
    return 'El nombre debe tener al menos 2 caracteres.';
  }

  const correo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!correo.test(datos.correo.trim())) {
    return 'Ingresa un correo electrónico válido.';
  }

  if (datos.password.length < 8) {
    return 'La contraseña debe tener al menos 8 caracteres.';
  }

  if (
    !/[A-Z]/.test(datos.password) ||
    !/[a-z]/.test(datos.password) ||
    !/[0-9]/.test(datos.password)
  ) {
    return 'La contraseña debe incluir mayúsculas, minúsculas y números.';
  }

  return null;
}

// Convertir hexadecimal a bytes de forma segura
function hexABytes(hex: string): Uint8Array {
  const limpio = hex.trim();
  if (
    limpio.length === 0 ||
    limpio.length % 2 !== 0 ||
    !/^[0-9a-fA-F]+$/.test(limpio)
  ) {
    throw new Error('Formato de sal inválido.');
  }

  const resultado = new Uint8Array(limpio.length / 2);

  for (let i = 0; i < resultado.length; i++) {
    resultado[i] = parseInt(limpio.substring(i * 2, i * 2 + 2), 16);
  }

  return resultado;
}

// Generar hash mediante PBKDF2
async function generarHash(
  password: string,
  salt: Uint8Array
): Promise<string> {
  const resultado = await pbkdf2Async(
    sha256,
    utf8ToBytes(password),
    salt,
    {
      c: ITERACIONES,
      dkLen: LONGITUD_HASH,
    }
  );

  return bytesToHex(resultado);
}

// Comparar hashes en tiempo constante
function compararHash(a: string, b: string): boolean {
  if (a.length !== b.length) return false;

  let diferencia = 0;

  for (let i = 0; i < a.length; i++) {
    diferencia |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }

  return diferencia === 0;
}

// Generar token aleatorio
async function generarToken(): Promise<string> {
  const bytes = await getRandomBytesAsync(32);
  return bytesToHex(bytes);
}

// Calcular huella del token
function calcularHashToken(token: string): string {
  return bytesToHex(sha256(utf8ToBytes(token)));
}

// Registrar usuario
export async function registrarUsuario(
  db: SQLiteDatabase,
  datos: DatosRegistro
): Promise<number> {
  const error = validarRegistro(datos);

  if (error) throw new Error(error);

  const nombre = datos.nombre.trim();
  const correo = datos.correo.trim().toLowerCase();

  const existente = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM usuarios WHERE correo = ?',
    correo
  );

  if (existente) {
    throw new Error('No se pudo completar el registro.');
  }

  const salt = await getRandomBytesAsync(LONGITUD_SAL);
  const passwordHash = await generarHash(datos.password, salt);

  try {
    const resultado = await db.runAsync(
      `INSERT INTO usuarios
      (nombre, correo, password_hash, salt, creado_en)
      VALUES (?, ?, ?, ?, ?)`,
      nombre,
      correo,
      passwordHash,
      bytesToHex(salt),
      new Date().toISOString()
    );

    return resultado.lastInsertRowId;
  } catch {
    throw new Error('No se pudo completar el registro.');
  }
}

// Crear usuario de prueba si aún no existe en la base local
export async function asegurarUsuarioDemo(db: SQLiteDatabase): Promise<void> {
  const existente = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM usuarios WHERE correo = ?',
    CREDENCIAL_DEMO.correo
  );

  if (existente) return;

  await registrarUsuario(db, CREDENCIAL_DEMO);
}

// Crear usuario de prueba y simular una sesión expirada en SQLite y SecureStore
export async function simularSesionVencida(
  db: SQLiteDatabase
): Promise<void> {
  const correoNormalizado = CREDENCIAL_VENCIDA.correo.trim().toLowerCase();

  let usuario = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM usuarios WHERE correo = ?',
    correoNormalizado
  );

  if (!usuario) {
    const id = await registrarUsuario(db, CREDENCIAL_VENCIDA);
    usuario = { id };
  }

  // Generar token y guardarlo en SecureStore como si hubiera iniciado sesión antes
  const token = await generarToken();
  const tokenHash = calcularHashToken(token);

  const ahora = Date.now();
  const creadoHaceDosHoras = new Date(ahora - 2 * 60 * 60 * 1000).toISOString();
  const expiradoHaceUnaHora = new Date(ahora - 60 * 60 * 1000).toISOString();

  await db.runAsync(
    `INSERT INTO sesiones
    (usuario_id, token_hash, creado_en, expiracion, revocada)
    VALUES (?, ?, ?, ?, 0)`,
    usuario.id,
    tokenHash,
    creadoHaceDosHoras,
    expiradoHaceUnaHora
  );

  await SecureStore.setItemAsync(CLAVE_TOKEN, token);
}

// Resultado del inicio de sesión
export type ResultadoLogin = {
  usuarioId: number;
  nombre: string;
  token: string;
};

// Iniciar sesión
export async function iniciarSesion(
  db: SQLiteDatabase,
  correo: string,
  password: string
): Promise<ResultadoLogin> {
  const correoNormalizado = correo.trim().toLowerCase();

  if (
    !correoNormalizado ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoNormalizado) ||
    !password
  ) {
    throw new Error('Correo o contraseña incorrectos.');
  }

  const usuario = await db.getFirstAsync<{
    id: number;
    nombre: string;
    password_hash: string;
    salt: string;
    intentos_fallidos: number;
    bloqueado_hasta: string | null;
  }>(
    `SELECT id, nombre, password_hash, salt,
    intentos_fallidos, bloqueado_hasta
    FROM usuarios WHERE correo = ?`,
    correoNormalizado
  );

  if (!usuario) {
    throw new Error('Correo o contraseña incorrectos.');
  }

  const ahora = new Date();

  // Comprobar bloqueo temporal
  if (
    usuario.bloqueado_hasta &&
    new Date(usuario.bloqueado_hasta).getTime() > ahora.getTime()
  ) {
    throw new Error('Acceso temporalmente no disponible.');
  }

  // Reiniciar contador si el bloqueo ya venció
  if (
    usuario.bloqueado_hasta &&
    new Date(usuario.bloqueado_hasta).getTime() <= ahora.getTime()
  ) {
    await db.runAsync(
      `UPDATE usuarios
       SET intentos_fallidos = 0, bloqueado_hasta = NULL
       WHERE id = ?`,
      usuario.id
    );

    usuario.intentos_fallidos = 0;
    usuario.bloqueado_hasta = null;
  }

  // Recuperar la sal y comprobar la contraseña
  const salt = hexABytes(usuario.salt);
  const hashIngresado = await generarHash(password, salt);

  if (!compararHash(hashIngresado, usuario.password_hash)) {
    const intentos = usuario.intentos_fallidos + 1;

    if (intentos >= MAX_INTENTOS) {
      const bloqueo = new Date(
        ahora.getTime() + MINUTOS_BLOQUEO * 60 * 1000
      ).toISOString();

      await db.runAsync(
        `UPDATE usuarios
         SET intentos_fallidos = ?, bloqueado_hasta = ?
         WHERE id = ?`,
        intentos,
        bloqueo,
        usuario.id
      );

      throw new Error('Acceso temporalmente no disponible.');
    }

    await db.runAsync(
      `UPDATE usuarios
       SET intentos_fallidos = ?
       WHERE id = ?`,
      intentos,
      usuario.id
    );

    throw new Error('Correo o contraseña incorrectos.');
  }

  // Restablecer intentos después del acceso correcto
  await db.runAsync(
    `UPDATE usuarios
     SET intentos_fallidos = 0, bloqueado_hasta = NULL
     WHERE id = ?`,
    usuario.id
  );

  // Crear token y sesión
  const token = await generarToken();
  const tokenHash = calcularHashToken(token);

  const creado = new Date();
  const expiracion = new Date(creado.getTime() + DURACION_SESION);

  const sesion = await db.runAsync(
    `INSERT INTO sesiones
    (usuario_id, token_hash, creado_en, expiracion, revocada)
    VALUES (?, ?, ?, ?, 0)`,
    usuario.id,
    tokenHash,
    creado.toISOString(),
    expiracion.toISOString()
  );

  try {
    await SecureStore.setItemAsync(CLAVE_TOKEN, token);
  } catch {
    await db.runAsync(
      'UPDATE sesiones SET revocada = 1 WHERE id = ?',
      sesion.lastInsertRowId
    );

    throw new Error('No se pudo guardar la sesión.');
  }

  return {
    usuarioId: usuario.id,
    nombre: usuario.nombre,
    token,
  };
}

// Verificar si existe una sesión válida
export async function verificarSesion(
  db: SQLiteDatabase
): Promise<boolean> {
  try {
    const token = await SecureStore.getItemAsync(CLAVE_TOKEN);

    if (!token) return false;

    const tokenHash = calcularHashToken(token);
    const ahoraIso = new Date().toISOString();

    const sesion = await db.getFirstAsync<{ id: number }>(
      `SELECT id FROM sesiones
       WHERE token_hash = ?
       AND expiracion > ?
       AND revocada = 0`,
      tokenHash,
      ahoraIso
    );

    if (!sesion) {
      await db.runAsync(
        `UPDATE sesiones
         SET revocada = 1
         WHERE token_hash = ?`,
        tokenHash
      );
      await SecureStore.deleteItemAsync(CLAVE_TOKEN);
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

// Cerrar sesión
export async function cerrarSesion(
  db: SQLiteDatabase
): Promise<void> {
  try {
    const token = await SecureStore.getItemAsync(CLAVE_TOKEN);

    if (token) {
      const tokenHash = calcularHashToken(token);

      await db.runAsync(
        `UPDATE sesiones
         SET revocada = 1
         WHERE token_hash = ?`,
        tokenHash
      );
    }
  } finally {
    try {
      await SecureStore.deleteItemAsync(CLAVE_TOKEN);
    } catch {
      // Evita que un fallo secundario de borrado en SecureStore rompa el cierre
    }
  }
}