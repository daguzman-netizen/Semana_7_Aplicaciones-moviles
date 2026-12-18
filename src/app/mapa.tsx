import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { MapaReportes } from '../components/MapaReportes';
import { listarReportes, type Reporte } from '../db/reportes';
import {
    listarReportesPublicos,
    mensajeDeError,
    type ReportePublico,
} from '../servicios/reportesNube';

type EstadoNube =
  | { tipo: 'cargando' }
  | { tipo: 'listo' }
  | { tipo: 'error'; mensaje: string };

export default function MapaScreen() {
  const db = useSQLiteContext();
  const [mios, setMios] = useState<Reporte[]>([]);
  const [comunidad, setComunidad] = useState<ReportePublico[]>([]);
  const [estado, setEstado] = useState<EstadoNube>({ tipo: 'cargando' });

  const cargar = useCallback(async () => {
    const todos = await listarReportes(db);
    setMios(todos.filter((r) => r.latitud != null && r.longitud != null));

    setEstado({ tipo: 'cargando' });
    try {
      const publicos = await listarReportesPublicos();
      const misIdsRemotos = new Set(
        todos.map((r) => r.remoto_id).filter((id): id is number => id != null)
      );
      setComunidad(publicos.filter((p) => !misIdsRemotos.has(p.id)));
      setEstado({ tipo: 'listo' });
    } catch (e) {
      setEstado({ tipo: 'error', mensaje: mensajeDeError(e) });
    }
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar])
  );

  const barra = (
    <View style={styles.barra}>
      {estado.tipo === 'cargando' && (
        <Text style={styles.textoBarra}>🌐 Cargando reportes de la comunidad…</Text>
      )}
      {estado.tipo === 'listo' && (
        <Text style={styles.textoBarra}>
          🌐 {comunidad.length} de la comunidad · {mios.length} tuyos
        </Text>
      )}
      {estado.tipo === 'error' && (
        <>
          <Text style={[styles.textoBarra, styles.error, { flex: 1 }]}>
            {estado.mensaje}
          </Text>
          <Pressable onPress={cargar} style={styles.reintentar}>
            <Text style={styles.textoReintentar}>Reintentar</Text>
          </Pressable>
        </>
      )}
    </View>
  );

  if (mios.length === 0 && comunidad.length === 0) {
    return (
      <View style={{ flex: 1, backgroundColor: '#F0F7F1' }}>
        {barra}
        <View style={styles.vacio}>
          <Text style={{ fontSize: 40 }}>🗺️</Text>
          <Text style={styles.textoVacio}>
            Aún no hay reportes con ubicación. Usa 📍 Ubicación al crear uno.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      {barra}
      <MapaReportes reportes={mios} comunidad={comunidad} />
    </View>
  );
}

const styles = StyleSheet.create({
  barra: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderColor: '#D5E2D7',
  },
  textoBarra: { color: '#1E2F23', fontSize: 13, fontWeight: '600' },
  error: { color: '#B91C1C' },
  reintentar: {
    backgroundColor: '#236B45',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  textoReintentar: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  vacio: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 10 },
  textoVacio: { textAlign: 'center', color: '#647568' },
});