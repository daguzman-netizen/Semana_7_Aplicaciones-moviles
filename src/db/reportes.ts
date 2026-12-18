import type { SQLiteDatabase } from 'expo-sqlite';

export type CategoriaNube = 'basura' | 'areas_verdes' | 'agua' | 'otro';

export const CATEGORIAS: { valor: CategoriaNube; etiqueta: string; icono: string }[] = [
  { valor: 'basura', etiqueta: 'Basura', icono: '🗑️' },
  { valor: 'areas_verdes', etiqueta: 'Áreas verdes', icono: '🌳' },
  { valor: 'agua', etiqueta: 'Agua', icono: '💧' },
  { valor: 'otro', etiqueta: 'Otro', icono: '📌' },
];

type FilaReporte = {
  id: number;
  titulo: string;
  categoria: string;
  barrio: string;
  resuelto: number;
  creado_en: string;
  usuario_id: number | null;
  foto_uri: string | null;
  latitud: number | null;
  longitud: number | null;
  remoto_id: number | null;
};

export type Reporte = Omit<FilaReporte, 'resuelto'> & { resuelto: boolean };

export type NuevoReporte = {
  titulo: string;
  categoria: CategoriaNube;
  barrio: string;
  fotoUri?: string | null;
  latitud?: number | null;
  longitud?: number | null;
};

const aReporte = (f: FilaReporte): Reporte => ({ ...f, resuelto: f.resuelto === 1 });

export function validarReporte(datos: NuevoReporte): string | null {
  if (datos.titulo.trim().length < 5) return 'El título debe tener al menos 5 caracteres.';
  if (!CATEGORIAS.some((c) => c.valor === datos.categoria)) return 'Elige una categoría válida.';
  if (datos.barrio.trim().length === 0) return 'Indica el barrio o sector.';
  const tieneLat = datos.latitud != null;
  const tieneLon = datos.longitud != null;
  if (tieneLat !== tieneLon) return 'La ubicación está incompleta.';
  if (tieneLat && (Math.abs(datos.latitud!) > 90 || Math.abs(datos.longitud!) > 180)) {
    return 'La ubicación no es válida.';
  }
  return null;
}

export async function listarReportes(db: SQLiteDatabase, usuarioId?: number | null): Promise<Reporte[]> {
  const filas =
    usuarioId != null
      ? await db.getAllAsync<FilaReporte>(
          'SELECT * FROM reportes WHERE usuario_id = ? OR usuario_id IS NULL ORDER BY resuelto ASC, id DESC',
          usuarioId
        )
      : await db.getAllAsync<FilaReporte>('SELECT * FROM reportes ORDER BY resuelto ASC, id DESC');
  return filas.map(aReporte);
}

export async function crearReporte(
  db: SQLiteDatabase,
  usuarioId: number | null,
  datos: NuevoReporte
): Promise<number> {
  const error = validarReporte(datos);
  if (error) throw new Error(error);

  const res = await db.runAsync(
    `INSERT INTO reportes
      (titulo, categoria, barrio, resuelto, creado_en, usuario_id, foto_uri, latitud, longitud)
     VALUES (?, ?, ?, 0, ?, ?, ?, ?, ?)`,
    datos.titulo.trim(),
    datos.categoria,
    datos.barrio.trim(),
    new Date().toISOString(),
    usuarioId,
    datos.fotoUri ?? null,
    datos.latitud ?? null,
    datos.longitud ?? null
  );
  return res.lastInsertRowId;
}

export async function cambiarEstado(
  db: SQLiteDatabase,
  usuarioId: number | null,
  id: number,
  resuelto: boolean
): Promise<void> {
  if (usuarioId != null) {
    await db.runAsync(
      'UPDATE reportes SET resuelto = ? WHERE id = ? AND (usuario_id = ? OR usuario_id IS NULL)',
      resuelto ? 1 : 0,
      id,
      usuarioId
    );
  } else {
    await db.runAsync('UPDATE reportes SET resuelto = ? WHERE id = ?', resuelto ? 1 : 0, id);
  }
}

export async function marcarPublicado(
  db: SQLiteDatabase,
  usuarioId: number | null,
  id: number,
  remotoId: number
): Promise<void> {
  if (usuarioId != null) {
    await db.runAsync(
      'UPDATE reportes SET remoto_id = ? WHERE id = ? AND (usuario_id = ? OR usuario_id IS NULL)',
      remotoId,
      id,
      usuarioId
    );
  } else {
    await db.runAsync('UPDATE reportes SET remoto_id = ? WHERE id = ?', remotoId, id);
  }
}

export async function eliminarReporte(
  db: SQLiteDatabase,
  usuarioId: number | null,
  id: number
): Promise<void> {
  if (usuarioId != null) {
    await db.runAsync(
      'DELETE FROM reportes WHERE id = ? AND (usuario_id = ? OR usuario_id IS NULL)',
      id,
      usuarioId
    );
  } else {
    await db.runAsync('DELETE FROM reportes WHERE id = ?', id);
  }
}

export async function contarPendientes(db: SQLiteDatabase, usuarioId?: number | null): Promise<number> {
  const fila =
    usuarioId != null
      ? await db.getFirstAsync<{ total: number }>(
          'SELECT COUNT(*) AS total FROM reportes WHERE resuelto = 0 AND (usuario_id = ? OR usuario_id IS NULL)',
          usuarioId
        )
      : await db.getFirstAsync<{ total: number }>('SELECT COUNT(*) AS total FROM reportes WHERE resuelto = 0');
  return fila?.total ?? 0;
}