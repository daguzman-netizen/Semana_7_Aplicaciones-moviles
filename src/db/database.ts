import type { SQLiteDatabase } from 'expo-sqlite';

export const VERSION_BD = 4;

export async function migrarBaseDeDatos(db: SQLiteDatabase): Promise<void> {
  const fila = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let versionActual = fila?.user_version ?? 0;

  if (versionActual >= VERSION_BD) return;

  if (versionActual < 1) {
    await db.execAsync(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;
      CREATE TABLE IF NOT EXISTS reportes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        titulo TEXT NOT NULL,
        categoria TEXT NOT NULL,
        barrio TEXT NOT NULL,
        resuelto INTEGER NOT NULL DEFAULT 0,
        creado_en TEXT NOT NULL
      );
    `);
    versionActual = 1;
  }

  if (versionActual < 2) {
    await db.execAsync(`
      PRAGMA foreign_keys = ON;
      CREATE TABLE IF NOT EXISTS usuarios (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre TEXT NOT NULL,
        correo TEXT NOT NULL COLLATE NOCASE UNIQUE,
        password_hash TEXT NOT NULL,
        salt TEXT NOT NULL,
        intentos_fallidos INTEGER NOT NULL DEFAULT 0,
        bloqueado_hasta TEXT,
        creado_en TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS sesiones (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
        token_hash TEXT NOT NULL,
        creado_en TEXT NOT NULL,
        expiracion TEXT NOT NULL,
        revocada INTEGER NOT NULL DEFAULT 0
      );
      CREATE INDEX IF NOT EXISTS idx_sesiones_usuario_id ON sesiones(usuario_id);
      CREATE INDEX IF NOT EXISTS idx_sesiones_token_hash ON sesiones(token_hash);
    `);

    const columnas = await db.getAllAsync<{ name: string }>('PRAGMA table_info(reportes)');
    if (!columnas.some((c) => c.name === 'usuario_id')) {
      await db.execAsync('ALTER TABLE reportes ADD COLUMN usuario_id INTEGER REFERENCES usuarios(id);');
    }
    versionActual = 2;
  }

  if (versionActual < 3) {
    const columnas = await db.getAllAsync<{ name: string }>('PRAGMA table_info(reportes)');
    const nombres = new Set(columnas.map((c) => c.name));
    if (!nombres.has('foto_uri')) await db.execAsync('ALTER TABLE reportes ADD COLUMN foto_uri TEXT;');
    if (!nombres.has('latitud')) await db.execAsync('ALTER TABLE reportes ADD COLUMN latitud REAL;');
    if (!nombres.has('longitud')) await db.execAsync('ALTER TABLE reportes ADD COLUMN longitud REAL;');
    versionActual = 3;
  }

  if (versionActual < 4) {
    const columnas = await db.getAllAsync<{ name: string }>('PRAGMA table_info(reportes)');
    if (!columnas.some((c) => c.name === 'remoto_id')) {
      await db.execAsync('ALTER TABLE reportes ADD COLUMN remoto_id INTEGER;');
    }
    versionActual = 4;
  }

  await db.execAsync(`PRAGMA user_version = ${VERSION_BD}`);
}