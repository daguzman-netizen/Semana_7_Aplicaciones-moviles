import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { formatoCoordenadas } from '../app/nativo/ubicacion';
import { CATEGORIAS, type Reporte } from '../db/reportes';

type Props = {
  reporte: Reporte;
  onAlternarResuelto: (reporte: Reporte) => void;
  onEliminar: (reporte: Reporte) => void;
  onPublicar: (reporte: Reporte) => void;
  publicando: boolean;
};

export function ReporteItem({
  reporte,
  onAlternarResuelto,
  onEliminar,
  onPublicar,
  publicando,
}: Props) {
  const cat = CATEGORIAS.find((c) => c.valor === reporte.categoria);
  const tieneUbicacion = reporte.latitud != null && reporte.longitud != null;

  return (
    <View style={[styles.tarjeta, reporte.resuelto && styles.tarjetaResuelta]}>
      <View style={styles.encabezado}>
        <Text style={styles.categoria}>
          {cat?.icono ?? '📌'} {cat?.etiqueta ?? reporte.categoria}
        </Text>
        <Text style={styles.estado}>{reporte.resuelto ? 'Resuelto' : 'Pendiente'}</Text>
      </View>

      <Text style={[styles.titulo, reporte.resuelto && styles.tachado]}>{reporte.titulo}</Text>
      <Text style={styles.barrio}>📍 {reporte.barrio}</Text>

      {tieneUbicacion && (
        <Text style={styles.coordenadas}>
          GPS: {formatoCoordenadas(reporte.latitud!, reporte.longitud!)}
        </Text>
      )}
      {reporte.remoto_id != null && (
        <Text style={styles.nube}>☁️ Publicado en la comunidad</Text>
      )}

      {reporte.foto_uri && (
        <Image source={{ uri: reporte.foto_uri }} style={styles.miniatura} />
      )}

      <View style={styles.acciones}>
        {tieneUbicacion && reporte.remoto_id == null && (
          <Pressable
            style={styles.botonNube}
            onPress={() => onPublicar(reporte)}
            disabled={publicando}
          >
            {publicando ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.textoBoton}>☁️ Publicar</Text>
            )}
          </Pressable>
        )}

        <Pressable style={styles.botonEstado} onPress={() => onAlternarResuelto(reporte)}>
          <Text style={styles.textoEstado}>
            {reporte.resuelto ? 'Marcar pendiente' : 'Marcar resuelto'}
          </Text>
        </Pressable>

        <Pressable style={styles.botonEliminar} onPress={() => onEliminar(reporte)}>
          <Text style={styles.textoEliminar}>Eliminar</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#D5E2D7',
    gap: 6,
  },
  tarjetaResuelta: { opacity: 0.72, backgroundColor: '#F4F8F5' },
  encabezado: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  categoria: { fontSize: 13, fontWeight: '700', color: '#236B45' },
  estado: { fontSize: 12, fontWeight: '700', color: '#4B5E50' },
  titulo: { fontSize: 16, fontWeight: '700', color: '#1E2F23' },
  tachado: { textDecorationLine: 'line-through', color: '#647568' },
  barrio: { fontSize: 13, color: '#4B5E50' },
  coordenadas: { fontSize: 12, color: '#287A4D', fontWeight: '600' },
  nube: { fontSize: 12, color: '#1D4ED8', fontWeight: '700' },
  miniatura: { width: '100%', height: 165, borderRadius: 10, marginTop: 4 },
  acciones: { flexDirection: 'row', gap: 8, marginTop: 6, flexWrap: 'wrap' },
  botonNube: {
    backgroundColor: '#1D4ED8',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  botonEstado: {
    flex: 1,
    backgroundColor: '#E8F5EC',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  botonEliminar: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  textoBoton: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  textoEstado: { color: '#236B45', fontWeight: '700', fontSize: 13 },
  textoEliminar: { color: '#B91C1C', fontWeight: '700', fontSize: 13 },
});